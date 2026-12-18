/* Piano Melody API — Cloudflare Worker với D1 (SQLite) + R2 (file) */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Content-Type': 'application/json;charset=utf-8'
};

const TABLES = {
  users: ['id','username','password','displayName','role','teacherId','branches','phone','status','createdAt'],
  branches: ['id','name','color'],
  teachers: ['id','name','phone','branchId','unitPrice','color'],
  packages: ['months','price'],
  students: ['id','code','name','nickname','phone','parentName','branchId','teacherId','courseMonths','startDate','endDate','renewalDate','fee','discount','paid','status','method','paidDate','note','createdAt'],
  receipts: ['id','code','studentId','issueDate','renewalDate','total','paid','months','branchId','note'],
  payments: ['id','studentId','receiptId','amount','method','paidAt','note'],
  enrollments: ['id','studentId','code','months','startDate','endDate','renewalDate','fee','discount','paid','status','note','createdAt'],
  reports: ['id','studentId','teacherId','rating','note','videoUrl','reportDate','dueDate','sentAt','createdAt','parentViewedAt'],
  schedules: ['id','teacherId','branchId','day','shift','start','end','studentIds'],
  attendance: ['id','teacherId','month','off','extra','bonus','deduction','paid'],
  sessionLogs: ['id','scheduleId','teacherId','branchId','date','start','end','studentId','status','note','createdBy','createdAt','updatedAt'],
  parentLinks: ['id','studentId','token','createdAt','expiresAt','revoked','lastViewedAt','viewCount'],
  notifications: ['id','type','studentId','studentName','branchName','channel','status','message','dedupeKey','sentAt','createdBy']
};
const MANAGER_SYNC_TABLES = new Set(['students', 'receipts', 'payments', 'enrollments', 'reports', 'schedules', 'sessionLogs', 'parentLinks', 'notifications']);
const TEACHER_SYNC_TABLES = new Set(['reports', 'sessionLogs', 'notifications']);
const PK = { packages: 'months' };
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_PREFIXES = ['image/', 'video/', 'application/pdf'];

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: CORS });

const toHex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
const fromHex = hex => new Uint8Array((hex.match(/.{1,2}/g) || []).map(b => parseInt(b, 16)));

async function pbkdf2Hex(password, salt, iterations = 100000) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
  return toHex(bits);
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iterations = 100000;
  const hash = await pbkdf2Hex(password, salt, iterations);
  return `pbkdf2$${iterations}$${toHex(salt)}$${hash}`;
}

async function verifyPassword(password, stored) {
  if (!stored) return { ok: false, upgraded: false };
  if (stored.startsWith('pbkdf2$')) {
    const [, iterStr, saltHex, expectedHex] = stored.split('$');
    const actualHex = await pbkdf2Hex(password, fromHex(saltHex), Number(iterStr) || 100000);
    if (actualHex.length !== expectedHex.length) return { ok: false, upgraded: false };
    let diff = 0;
    for (let i = 0; i < actualHex.length; i++) diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
    return { ok: diff === 0, upgraded: false };
  }
  // Hỗ trợ nâng cấp mật khẩu plaintext từ dữ liệu seed ban đầu
  return { ok: stored === password, upgraded: stored === password };
}

function parseBranches(val) {
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val || '[]'); } catch (e) { return []; }
}

function sanitizeUser(u) {
  return {
    id: u.id, username: u.username, displayName: u.displayName,
    role: u.role, teacherId: u.teacherId || null, branches: parseBranches(u.branches),
    phone: u.phone || '', status: u.status, createdAt: u.createdAt
  };
}

const BANK_BINS = {
  VIETCOMBANK: '970436', VCB: '970436', VIETINBANK: '970415', BIDV: '970418',
  AGRIBANK: '970405', TECHCOMBANK: '970407', TCB: '970407', MB: '970422', MBBANK: '970422',
  ACB: '970416', VPBANK: '970432', SACOMBANK: '970403', VIB: '970441', SHB: '970443',
  HDBANK: '970437', TPBANK: '970423', MSB: '970426', OCB: '970448', SEABANK: '970440'
};
function stripAccents(s = '') { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'); }
function crc16VietQr(str) {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
    crc &= 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function buildVietQrPayload({ bankName, account, amount, content, holder } = {}) {
  const f = (id, val) => `${id}${String(String(val).length).padStart(2, '0')}${val}`;
  const key = stripAccents(bankName || '').toUpperCase().replace(/[^A-Z]/g, '');
  const bin = BANK_BINS[key] || '970436';
  const acc = String(account || '').replace(/\D/g, '') || '0123456789';
  const merchant = f('00', 'A000000727') + f('01', bin) + f('02', acc);
  const cleanContent = stripAccents(content || '').slice(0, 25);
  let payload = f('00', '01') + f('01', '12') + f('38', merchant) + f('53', '704');
  if (Number(amount) > 0) payload += f('54', String(Math.round(Number(amount))));
  payload += f('58', 'VN');
  payload += f('59', stripAccents(holder || 'PIANO MELODY').slice(0, 25).toUpperCase());
  payload += f('60', 'DA NANG');
  if (cleanContent) payload += f('62', f('08', cleanContent));
  payload += '6304';
  return payload + crc16VietQr(payload);
}

async function ensureSessionsTable(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, userId TEXT NOT NULL, expiresAt TEXT NOT NULL)').run();
}
// Nâng cấp mềm cho D1 cũ: thêm cột studentIds/parentViewedAt + bảng sessionLogs/parentLinks/notifications nếu chưa có.
async function ensureClassTables(db) {
  try { await db.prepare('ALTER TABLE schedules ADD COLUMN studentIds TEXT').run(); } catch (e) { /* đã có cột */ }
  try { await db.prepare('ALTER TABLE reports ADD COLUMN parentViewedAt TEXT').run(); } catch (e) { /* đã có cột */ }
  await db.prepare(`CREATE TABLE IF NOT EXISTS sessionLogs (
    id TEXT PRIMARY KEY, scheduleId TEXT NOT NULL, teacherId TEXT, branchId TEXT,
    date TEXT NOT NULL, start TEXT, end TEXT, studentId TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'present', note TEXT NOT NULL DEFAULT '',
    createdBy TEXT, createdAt TEXT, updatedAt TEXT
  )`).run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS parentLinks (
    id TEXT PRIMARY KEY, studentId TEXT NOT NULL, token TEXT NOT NULL,
    createdAt TEXT, expiresAt TEXT, revoked INTEGER NOT NULL DEFAULT 0,
    lastViewedAt TEXT, viewCount INTEGER NOT NULL DEFAULT 0
  )`).run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY, type TEXT NOT NULL, studentId TEXT NOT NULL, studentName TEXT,
    branchName TEXT, channel TEXT, status TEXT, message TEXT, dedupeKey TEXT,
    sentAt TEXT, createdBy TEXT
  )`).run();
}
function vietToday() {
  const now = new Date();
  const utc7 = new Date(now.getTime() + (now.getTimezoneOffset() * 60000) + 7 * 3600000);
  return utc7.toISOString().slice(0, 10);
}
async function getValidParentLink(db, token) {
  if (!token) return null;
  const link = await db.prepare('SELECT * FROM parentLinks WHERE token=?').bind(token).first();
  if (!link || Number(link.revoked) === 1 || link.revoked === 'true') return null;
  if ((link.expiresAt || '') < vietToday()) return null;
  return link;
}
function parseStudentIds(val) {
  if (Array.isArray(val)) return val.map(String);
  try { const p = JSON.parse(val || '[]'); return Array.isArray(p) ? p.map(String) : []; } catch (e) { return []; }
}
function safeHttpUrl(val) {
  const s = String(val || '');
  return /^https?:\/\//i.test(s) ? s : '';
}

async function requireUser(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  await ensureSessionsTable(env.DB);
  const row = await env.DB.prepare(
    'SELECT u.* FROM sessions s JOIN users u ON u.id = s.userId WHERE s.token = ? AND s.expiresAt > ? AND u.status = ?'
  ).bind(m[1], new Date().toISOString(), 'active').first();
  return row ? sanitizeUser(row) : null;
}

function upsertSQL(table, row) {
  const cols = TABLES[table].filter(c => c in row);
  const pk = PK[table] || 'id';
  const marks = cols.map(() => '?').join(',');
  const sets = cols.filter(c => c !== pk).map(c => `${c}=excluded.${c}`).join(',');
  const conflict = sets ? `ON CONFLICT(${pk}) DO UPDATE SET ${sets}` : `ON CONFLICT(${pk}) DO NOTHING`;
  const sql = `INSERT INTO ${table} (${cols.join(',')}) VALUES (${marks}) ${conflict}`;
  const values = cols.map(c => {
    const v = row[c];
    return typeof v === 'object' && v !== null ? JSON.stringify(v) : v ?? null;
  });
  return { sql, values };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    try {
      if (path === '/api/health') return json({ ok: true, app: env.APP_NAME, d1: !!env.DB, r2: !!env.R2, assets: !!env.ASSETS });

      if (path === '/api/login' && request.method === 'POST') {
        const { username, password } = await request.json();
        const user = await env.DB.prepare('SELECT * FROM users WHERE username=? AND status=?').bind(String(username || '').trim(), 'active').first();
        const check = user ? await verifyPassword(String(password || ''), user.password) : { ok: false };
        if (!check.ok) return json({ error: 'Tài khoản hoặc mật khẩu không đúng' }, 401);
        if (check.upgraded) {
          const hashed = await hashPassword(String(password));
          await env.DB.prepare('UPDATE users SET password=? WHERE id=?').bind(hashed, user.id).run();
        }
        await ensureSessionsTable(env.DB);
        const token = crypto.randomUUID() + '-' + toHex(crypto.getRandomValues(new Uint8Array(16)));
        const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
        await env.DB.prepare('INSERT INTO sessions (token, userId, expiresAt) VALUES (?, ?, ?)').bind(token, user.id, expiresAt).run();
        return json({ token, user: sanitizeUser(user) });
      }

      if (path === '/api/logout' && request.method === 'POST') {
        const auth = request.headers.get('Authorization') || '';
        const m = auth.match(/^Bearer\s+(.+)$/i);
        if (m) {
          await ensureSessionsTable(env.DB);
          await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(m[1]).run();
        }
        return json({ ok: true });
      }

      if (path === '/api/password' && request.method === 'POST') {
        const authUser = await requireUser(request, env);
        if (!authUser) return json({ error: 'Chưa đăng nhập' }, 401);
        const { oldPassword, newPassword } = await request.json();
        if (String(newPassword || '').length < 6) return json({ error: 'Mật khẩu mới tối thiểu 6 ký tự' }, 400);
        const row = await env.DB.prepare('SELECT password FROM users WHERE id=?').bind(authUser.id).first();
        const check = row ? await verifyPassword(String(oldPassword || ''), row.password) : { ok: false };
        if (!check.ok) return json({ error: 'Mật khẩu hiện tại không đúng' }, 401);
        const hashed = await hashPassword(String(newPassword));
        await env.DB.prepare('UPDATE users SET password=? WHERE id=?').bind(hashed, authUser.id).run();
        return json({ ok: true });
      }

      // Cổng phụ huynh công khai: chỉ đọc theo token riêng của từng học viên, không cần session quản trị.
      const parentMatch = path.match(/^\/api\/parent\/([^/]+)(\/view)?$/);
      if (parentMatch && (request.method === 'GET' || request.method === 'POST')) {
        await ensureClassTables(env.DB);
        const token = decodeURIComponent(parentMatch[1]);
        const link = await getValidParentLink(env.DB, token);
        if (!link) return json({ error: 'Liên kết hết hạn hoặc đã bị thu hồi' }, 404);
        const student = await env.DB.prepare('SELECT * FROM students WHERE id=?').bind(link.studentId).first();
        if (!student) return json({ error: 'Không tìm thấy học viên của liên kết này' }, 404);

        if (request.method === 'POST' && parentMatch[2] === '/view') {
          const body = await request.json().catch(() => ({}));
          const report = await env.DB.prepare('SELECT * FROM reports WHERE id=? AND studentId=?').bind(String(body.reportId || ''), student.id).first();
          if (!report) return json({ error: 'Không tìm thấy báo cáo' }, 404);
          const viewedAt = report.parentViewedAt || new Date().toISOString();
          if (!report.parentViewedAt) {
            await env.DB.prepare('UPDATE reports SET parentViewedAt=? WHERE id=?').bind(viewedAt, report.id).run();
          }
          return json({ ok: true, parentViewedAt: viewedAt });
        }
        if (request.method !== 'GET') return json({ error: 'Not found' }, 404);

        await env.DB.prepare('UPDATE parentLinks SET lastViewedAt=?, viewCount=COALESCE(viewCount,0)+1 WHERE id=?')
          .bind(new Date().toISOString(), link.id).run();
        const branch = student.branchId ? await env.DB.prepare('SELECT * FROM branches WHERE id=?').bind(student.branchId).first() : null;
        const teacher = student.teacherId ? await env.DB.prepare('SELECT * FROM teachers WHERE id=?').bind(student.teacherId).first() : null;
        const { results: allSchedules } = await env.DB.prepare('SELECT * FROM schedules').all();
        const dayNames = { 2: 'Thứ 2', 3: 'Thứ 3', 4: 'Thứ 4', 5: 'Thứ 5', 6: 'Thứ 6', 7: 'Thứ 7', 8: 'Chủ nhật' };
        const schedules = allSchedules
          .filter(sc => parseStudentIds(sc.studentIds).includes(String(student.id)) || (!parseStudentIds(sc.studentIds).length && sc.teacherId === student.teacherId))
          .map(sc => ({
            dayLabel: dayNames[sc.day] || ('Thứ ' + sc.day), shift: sc.shift, start: sc.start, end: sc.end,
            branchName: sc.branchId === branch?.id ? branch.name : (sc.branchId || ''), teacherName: teacher?.name || ''
          }));
        const { results: reports } = await env.DB.prepare('SELECT * FROM reports WHERE studentId=? ORDER BY reportDate DESC').bind(student.id).all();
        const set = await env.DB.prepare('SELECT key,value FROM settings').all();
        const st = Object.fromEntries(set.results.map(r => [r.key, r.value]));
        return json({
          center: st.centerName || env.APP_NAME || 'Piano Melody',
          phone: st.phone || '', thankYou: st.thankYou || '',
          linkExpiresAt: link.expiresAt,
          student: {
            code: student.code, name: student.name, nickname: student.nickname, status: student.status,
            startDate: student.startDate, endDate: student.endDate, renewalDate: student.renewalDate,
            courseMonths: student.courseMonths, parentName: student.parentName || '',
            branchName: branch?.name || '', teacherName: teacher?.name || '',
            fee: student.fee, discount: student.discount, paid: student.paid
          },
          schedules,
          reports: reports.map(r => ({
            id: r.id, rating: r.rating, note: r.note, videoUrl: safeHttpUrl(r.videoUrl),
            reportDate: r.reportDate, parentViewedAt: r.parentViewedAt || null
          }))
        });
      }

      if (path === '/api/bootstrap' && request.method === 'GET') {
        const authUser = await requireUser(request, env);
        if (!authUser) return json({ error: 'Chưa đăng nhập' }, 401);
        await ensureClassTables(env.DB);
        const out = {};
        for (const table of Object.keys(TABLES)) {
          const { results } = await env.DB.prepare(`SELECT * FROM ${table}`).all();
          out[table] = table === 'users' ? results.map(sanitizeUser) : results;
        }
        if (authUser.role === 'teacher') {
          const tid = authUser.teacherId || null;
          const ownTeacher = out.teachers.find(t => t.id === tid) || null;
          const ownStudents = tid ? out.students.filter(s => s.teacherId === tid) : [];
          const ownStudentIds = new Set(ownStudents.map(s => s.id));
          const ownBranchIds = new Set([
            ownTeacher?.branchId,
            ...ownStudents.map(s => s.branchId),
            ...out.schedules.filter(sc => sc.teacherId === tid).map(sc => sc.branchId)
          ].filter(Boolean));
          out.users = [authUser];
          out.branches = out.branches.filter(b => ownBranchIds.has(b.id));
          out.teachers = ownTeacher ? [ownTeacher] : [];
          out.schedules = tid ? out.schedules.filter(sc => sc.teacherId === tid) : [];
          out.attendance = tid ? out.attendance.filter(a => a.teacherId === tid) : [];
          out.students = ownStudents;
          out.receipts = out.receipts.filter(r => ownStudentIds.has(r.studentId));
          out.payments = out.payments.filter(p => ownStudentIds.has(p.studentId));
          out.enrollments = out.enrollments.filter(e => ownStudentIds.has(e.studentId));
          out.reports = tid ? out.reports.filter(r => r.teacherId === tid || ownStudentIds.has(r.studentId)) : [];
          out.sessionLogs = tid ? out.sessionLogs.filter(r => r.teacherId === tid || ownStudentIds.has(String(r.studentId))) : [];
          out.parentLinks = out.parentLinks.filter(r => ownStudentIds.has(String(r.studentId)));
          out.notifications = out.notifications.filter(r => ownStudentIds.has(String(r.studentId)));
        } else if (authUser.role !== 'admin') {
          const ids = new Set(authUser.branches);
          const allowedStudents = new Set(out.students.filter(s => ids.has(s.branchId)).map(s => s.id));
          out.users = [authUser];
          out.attendance = [];
          out.branches = out.branches.filter(b => ids.has(b.id));
          out.teachers = out.teachers.filter(t => ids.has(t.branchId));
          out.schedules = out.schedules.filter(sc => ids.has(sc.branchId));
          out.students = out.students.filter(s => ids.has(s.branchId));
          out.receipts = out.receipts.filter(r => ids.has(r.branchId) || allowedStudents.has(r.studentId));
          out.payments = out.payments.filter(p => allowedStudents.has(p.studentId));
          out.enrollments = out.enrollments.filter(e => allowedStudents.has(e.studentId));
          out.reports = out.reports.filter(r => allowedStudents.has(r.studentId));
          out.sessionLogs = out.sessionLogs.filter(r => ids.has(r.branchId) || allowedStudents.has(String(r.studentId)));
          out.parentLinks = out.parentLinks.filter(r => allowedStudents.has(String(r.studentId)));
          out.notifications = out.notifications.filter(r => allowedStudents.has(String(r.studentId)));
        }
        const set = await env.DB.prepare('SELECT key,value FROM settings').all();
        out.settings = Object.fromEntries(set.results.map(r => [r.key, r.value]));
        return json(out);
      }

      if (path === '/api/sync' && request.method === 'POST') {
        const authUser = await requireUser(request, env);
        if (!authUser) return json({ error: 'Chưa đăng nhập' }, 401);
        await ensureClassTables(env.DB);
        const data = await request.json();
        const isAdminUser = authUser.role === 'admin';
        const isTeacherUser = authUser.role === 'teacher';
        const allowedBranches = new Set(authUser.branches);
        const allowedStudentIds = new Set(
          (Array.isArray(data.students) ? data.students : [])
            .filter(s => isTeacherUser ? s.teacherId === authUser.teacherId : allowedBranches.has(s.branchId))
            .map(s => String(s.id))
        );
        const existingPasswords = new Map();
        if (isAdminUser && Array.isArray(data.users)) {
          const curUsers = await env.DB.prepare('SELECT id, password FROM users').all();
          for (const u of curUsers.results) existingPasswords.set(String(u.id), u.password);
        }

        const batch = [];
        for (const table of Object.keys(TABLES)) {
          if (!Array.isArray(data[table])) continue;
          if (!isAdminUser && isTeacherUser && !TEACHER_SYNC_TABLES.has(table)) continue;
          if (!isAdminUser && !isTeacherUser && !MANAGER_SYNC_TABLES.has(table)) continue;
          let rows = data[table];
          if (!isAdminUser) {
            rows = rows.filter(r => {
              if (isTeacherUser) {
                if (table === 'reports') return r.teacherId === authUser.teacherId && allowedStudentIds.has(String(r.studentId));
                if (table === 'sessionLogs') return r.teacherId === authUser.teacherId && allowedStudentIds.has(String(r.studentId));
                if (table === 'notifications') return allowedStudentIds.has(String(r.studentId));
                return false;
              }
              if (table === 'students' || table === 'schedules') return allowedBranches.has(r.branchId);
              if (table === 'receipts' || table === 'sessionLogs') return allowedBranches.has(r.branchId) || allowedStudentIds.has(String(r.studentId));
              return allowedStudentIds.has(String(r.studentId));
            });
          }
          if (isAdminUser) {
            const existing = await env.DB.prepare(`SELECT ${PK[table] || 'id'} AS k FROM ${table}`).all();
            const keep = new Set(rows.map(r => String(r[PK[table] || 'id'])));
            for (const row of existing.results) {
              if (!keep.has(String(row.k))) batch.push(env.DB.prepare(`DELETE FROM ${table} WHERE ${PK[table] || 'id'}=?`).bind(row.k));
            }
          }
          for (const rawRow of rows) {
            const row = { ...rawRow };
            if (table === 'users') {
              if (row.password) {
                if (!String(row.password).startsWith('pbkdf2$')) row.password = await hashPassword(String(row.password));
              } else {
                const prev = existingPasswords.get(String(row.id));
                if (!prev) continue;
                row.password = prev;
              }
            }
            const q = upsertSQL(table, row);
            batch.push(env.DB.prepare(q.sql).bind(...q.values));
          }
        }
        if (isAdminUser && data.settings && typeof data.settings === 'object') {
          for (const [key, value] of Object.entries(data.settings)) {
            batch.push(env.DB.prepare('INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
              .bind(key, typeof value === 'object' ? JSON.stringify(value) : String(value)));
          }
        }
        for (let i = 0; i < batch.length; i += 50) {
          await env.DB.batch(batch.slice(i, i + 50));
        }
        return json({ ok: true, statements: batch.length });
      }

      if (path === '/api/upload' && request.method === 'POST') {
        const authUser = await requireUser(request, env);
        if (!authUser) return json({ error: 'Chưa đăng nhập' }, 401);
        const form = await request.formData();
        const file = form.get('file');
        if (!file || typeof file === 'string') return json({ error: 'Thiếu file' }, 400);
        if (file.size > MAX_UPLOAD_BYTES) return json({ error: 'File vượt quá 10MB' }, 413);
        const mime = String(file.type || '');
        if (!ALLOWED_MIME_PREFIXES.some(p => mime.startsWith(p))) return json({ error: 'Định dạng file không được hỗ trợ' }, 415);
        const safe = String(file.name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
        const key = `uploads/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${safe}`;
        await env.R2.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: mime || 'application/octet-stream' } });
        const base = (env.R2_PUBLIC_BASE || '').replace(/\/$/, '');
        return json({ ok: true, key, url: base ? `${base}/${key}` : null });
      }

      if (path === '/api/qr' && request.method === 'GET') {
        const payload = buildVietQrPayload({
          bankName: url.searchParams.get('bankName') || url.searchParams.get('bank') || 'Vietcombank',
          account: url.searchParams.get('account') || '0123456789',
          amount: url.searchParams.get('amount') || '0',
          content: url.searchParams.get('content') || '',
          holder: url.searchParams.get('holder') || 'PIANO MELODY'
        });
        return new Response(payload, { headers: { 'Content-Type': 'text/plain;charset=utf-8', 'Access-Control-Allow-Origin': '*' } });
      }

      // Mọi đường dẫn ngoài /api/*: phục vụ SPA tĩnh từ Workers Static Assets (binding ASSETS).
      if (!path.startsWith('/api/') && env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        if (assetRes.status !== 404) return assetRes;
        const indexRes = await env.ASSETS.fetch(new Request(new URL('/index.html', url.origin), request));
        if (indexRes.status === 200) return indexRes;
        return assetRes;
      }
      return json({ error: 'Not found' }, 404);
    } catch (err) {
      return json({ error: String(err && err.message || err) }, 500);
    }
  }
};

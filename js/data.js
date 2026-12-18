/* Lớp dữ liệu: schema giống Cloudflare D1, chạy local bằng localStorage.
   Khi triển khai lên Cloudflare, worker/src/index.js dùng đúng tên bảng này. */
const DB_KEY = 'piano_melody_db_v2';
const API_BASE = window.API_BASE || ''; // để trống = chế độ local

const PACKAGES = [
  { months: 1, price: 800000 }, { months: 2, price: 1600000 },
  { months: 3, price: 2300000 }, { months: 4, price: 3000000 },
  { months: 5, price: 3700000 }, { months: 6, price: 4400000 },
  { months: 7, price: 5100000 }, { months: 8, price: 5800000 },
  { months: 9, price: 6400000 }, { months: 10, price: 7000000 },
  { months: 11, price: 7600000 }, { months: 12, price: 8500000 }
];

const SEED_BRANCHES = [
  { id: 'br1', name: 'Cơ sở Hoàng Điệu', color: '#2563EB' },
  { id: 'br2', name: 'Cơ sở Thái Phiên', color: '#EF4444' },
  { id: 'br3', name: 'Cơ sở Phan Châu Trinh', color: '#16A34A' },
  { id: 'br4', name: 'Cơ sở Ngô Mây', color: '#F59E0B' }
];

const SEED_TEACHERS = [
  { id: 't1', name: 'Cô Lan Anh', phone: '09xxxxxxxxx', branchId: 'br1', unitPrice: 120000, color: '#BAE6FD' },
  { id: 't2', name: 'Cô Thu Hà', phone: '09xxxxxxxxx', branchId: 'br3', unitPrice: 110000, color: '#FED7AA' },
  { id: 't3', name: 'Thầy Đức Huy', phone: '09xxxxxxxxx', branchId: 'br4', unitPrice: 120000, color: '#CCFBF1' },
  { id: 't4', name: 'Cô Bảo Ngọc', phone: '09xxxxxxxxx', branchId: 'br1', unitPrice: 100000, color: '#FBCFE8' },
  { id: 't5', name: 'Cô Mai Phương', phone: '09xxxxxxxxx', branchId: 'br2', unitPrice: 115000, color: '#E5E7EB' },
  { id: 't6', name: 'Thầy Minh Quân', phone: '09xxxxxxxxx', branchId: 'br2', unitPrice: 130000, color: '#DDD6FE' }
];

const SEED_NAMES = [
  ['Đặng Thiên An', 'Mì'], ['Hoàng Gia An', 'Bình'], ['Hoàng Thiên An', 'Cún'],
  ['Bùi Thiên Bình', 'Bông'], ['Đỗ Thảo Bình', 'Nà'], ['Hoàng Thảo Bình', 'Su'],
  ['Đỗ Gia Châu', 'Bí'], ['Hoàng Bảo Châu', 'Gạo'], ['Võ Ngọc Châu', 'Sóc'],
  ['Bùi Thảo Dương', 'Mít'], ['Hoàng Anh Dương', 'Bá'], ['Phạm Thiên Dương', 'Bình'],
  ['Đỗ Thảo Hân', 'Tôm'], ['Hoàng Ngọc Hân', 'Bông'], ['Nguyễn Ngọc Phúc', 'Mít'],
  ['Võ Minh Quân', 'Nà'], ['Nguyễn Bảo Quân', 'Gạo'], ['Huỳnh Bảo Linh', 'Mít'],
  ['Hoàng Thiên An', 'Cún'], ['Phạm Tuệ Tâm', 'Gạo'], ['Hoàng Bảo Vy', 'Cún'],
  ['Võ Hoàng My', 'Nà'], ['Hoàng Thảo Bình', 'Su'], ['Trần Ngọc Long', 'Bình'],
  ['Lê Gia Vỹ', 'Bín'], ['Bùi Thảo Dương', 'Mít'], ['Hoàng Anh Dương', 'Bá'],
  ['Phạm Thiên Dương', 'Bình'], ['Đặng Bảo Quân', 'Tôm'], ['Võ Thị Ngọc Châu', 'Sóc'],
  ['Nguyễn Minh Anh', 'Miu'], ['Lê Ngọc Linh', 'Cún'], ['Huỳnh Tuệ Hân', 'Sù'],
  ['Phạm Tuệ Tâm', 'Gạo'], ['Hoàng Gia An', 'Bình'], ['Đỗ Gia Châu', 'Bí'],
  ['Nguyễn Thảo Hân', 'Tôm']
];

const SEED_PARENTS = ['Chị Thu Hà', 'Anh Linh', 'Chị Thùy Hà', 'Chị Mai Phương', 'Anh Đức Huy', 'Chị Bảo Ngọc'];
function buildSeed() {
  const students = [], receipts = [], payments = [], reports = [], enrollments = [];
  const T = today();
  SEED_NAMES.forEach(([name, nickname], i) => {
    const branch = SEED_BRANCHES[i % 4];
    const teacher = SEED_TEACHERS[i % 6];
    const months = [1, 3, 3, 4, 6, 12, 3, 3, 12, 3, 1, 4, 6, 3, 12, 3, 4, 3][i % 18];
    const DUE_OFFSETS = [-140, -95, -60, -35, -18, -4, 1, 3, 5, 7, 9, 16, 24, 38, 52, 70, 95, 120];
    const dueOffset = DUE_OFFSETS[i % DUE_OFFSETS.length];
    const renewal = addDays(T, dueOffset);
    const start = addMonths(renewal, -months);
    const end = addDays(renewal, -1);
    const pkg = PACKAGES.find(p => p.months === months) || PACKAGES[2];
    const discount = i % 7 === 0 ? 100000 : 0;
    const fee = pkg.price;
    const net = Math.max(0, fee - discount);
    const mode = i % 5;
    const isSoon = dueOffset >= 0 && dueOffset <= 9;
    let paid = mode === 0 ? 0 : mode === 1 ? Math.round(net * .5 / 1000) * 1000 : net;
    if (isSoon && i % 4 !== 0) paid = 0; // đảm bảo có học viên sắp phải nộp
    const status = i % 13 === 0 ? 'paused' : ((dueOffset < -30) || i % 17 === 0 ? 'expired' : 'active');
    const paidAt = i % 4 === 0 ? addDays(T, -((i % 10) + 1)) : start;
    const code = 'HV' + String(i + 1).padStart(4, '0');
    const student = {
      id: 's' + (i + 1), code, name, nickname, phone: '09xxxxxxxxx',
      parentName: SEED_PARENTS[i % SEED_PARENTS.length], branchId: branch.id,
      teacherId: teacher.id, courseMonths: months, startDate: start, endDate: end,
      renewalDate: renewal, fee, discount, paid, status,
      method: i % 3 === 0 ? 'Chuyển khoản' : 'Tiền mặt',
      paidDate: paid > 0 ? paidAt : null,
      note: '', createdAt: start
    };
    students.push(student);
    enrollments.push({
      id: 'en' + (i + 1), studentId: student.id, code: code + '-1', months,
      startDate: start, endDate: end, renewalDate: renewal, fee, discount, paid,
      status, note: '', createdAt: start
    });
    receipts.push({
      id: 'p' + (i + 1), code: 'P' + String(i + 1).padStart(4, '0'), studentId: student.id,
      issueDate: start, renewalDate: renewal, total: net, paid, months, branchId: branch.id, note: ''
    });
    if (paid > 0) payments.push({
      id: 'pay' + (i + 1), studentId: student.id, amount: paid, method: student.method,
      paidAt: paidAt, note: paid < net ? 'Thu một phần' : 'Thu đủ'
    });
  });

  const RATINGS = [
    [5, 'Nhớ tốt các nốt cơ bản, cần luyện thêm.'],
    [4, 'Nắm khá nhanh kiến thức, thực hành tốt.'],
    [3, 'Có luyện tập, cần thêm thời gian mỗi ngày.'],
    [2, 'Giữ nhịp ổn định, đôi lúc còn chậm.'],
    [5, 'Chăm chỉ, tích cực, hợp tác tốt.']
  ];
  for (let i = 0; i < 26; i++) {
    const s = students[(i * 3 + 2) % students.length];
    const [rating, note] = RATINGS[i % RATINGS.length];
    const reportDate = addDays(T, -((i * 9) % 190) - 3);
    reports.push({
      id: 'r' + (i + 1), studentId: s.id, teacherId: s.teacherId, rating,
      note, reportDate, dueDate: addDays(reportDate, 30),
      videoUrl: i % 3 === 0 ? 'https://youtu.be/demo-' + (i + 1) : '',
      sentAt: i % 4 === 0 ? addDays(reportDate, 2) : null,
      createdAt: reportDate
    });
  }

  const schedules = [
    ['t1','br1',2,'sáng','08:00','09:30'], ['t2','br2',3,'sáng','09:45','11:15'],
    ['t4','br2',4,'sáng','08:00','09:30'], ['t5','br3',5,'sáng','09:45','11:15'],
    ['t2','br3',6,'sáng','08:00','09:30'], ['t1','br1',7,'sáng','08:00','09:30'],
    ['t6','br4',7,'sáng','09:45','11:15'], ['t4','br1',8,'sáng','08:00','09:30'],
    ['t2','br3',2,'chiều','14:00','15:30'], ['t3','br4',3,'chiều','15:45','17:15'],
    ['t1','br2',4,'chiều','14:00','15:30'], ['t2','br3',5,'chiều','15:45','17:15'],
    ['t4','br1',6,'chiều','14:00','15:30'], ['t4','br4',7,'chiều','14:00','15:30'],
    ['t5','br2',7,'chiều','15:45','17:15'],
    ['t4','br1',2,'tối','17:30','19:00'], ['t5','br2',3,'tối','19:15','20:45'],
    ['t2','br4',4,'tối','17:30','19:00'], ['t3','br1',5,'tối','19:15','20:45'],
    ['t1','br1',6,'tối','17:30','19:00'], ['t4','br2',7,'tối','17:30','19:00'],
    ['t6','br2',7,'tối','19:15','20:45'], ['t2','br3',8,'tối','17:30','19:00']
  ].map((r, i) => {
    const byTeacher = students.filter(s => s.teacherId === r[0]);
    const preferred = byTeacher.filter(s => s.branchId === r[1]);
    const pool = preferred.length ? preferred : byTeacher;
    return {
      id: 'sc' + (i + 1), teacherId: r[0], branchId: r[1], day: r[2], shift: r[3], start: r[4], end: r[5],
      studentIds: pool.slice(0, (i % 2) + 1).map(s => s.id)
    };
  });

  return {
    meta: { version: 2, seededAt: new Date().toISOString() },
    settings: {
      shortName: 'PIANO MELODY', centerName: 'Trung tâm Piano Melody',
      slogan: 'Học đàn mỗi ngày', phone: '09xxxxxxxxx', address: '12 Hoàng Điệu, Đà Nẵng',
      logoUrl: 'assets/logo.svg', faviconUrl: 'assets/favicon.svg',
      thankYou: 'Cảm ơn quý phụ huynh đã tin tưởng Piano Melody!',
      bankName: 'Vietcombank', bankAccount: '0123456789', bankHolder: 'TRUNG TAM PIANO MELODY',
      alertDays: 9, reportDays: 30, currency: 'VND', dateFormat: 'dd/mm/yyyy', language: 'vi',
      reminderFeeEnabled: true, reminderReportEnabled: true, zaloWebhookUrl: ''
    },
    users: [
      { id: 'u1', username: 'admin', password: 'Admin@3647', displayName: 'Quản trị viên', role: 'admin', teacherId: null, branches: [], phone: '', status: 'active', createdAt: '2026-12-16 15:38' },
      { id: 'u2', username: 'quanly', password: 'Admin@3647', displayName: 'Quản lý Hoàng Điệu', role: 'manager', teacherId: null, branches: ['br1', 'br2'], phone: '09xxxxxxxxx', status: 'active', createdAt: '2026-12-16 15:38' },
      { id: 'u3', username: 'giaovien', password: 'Admin@3647', displayName: 'Cô Lan Anh', role: 'teacher', teacherId: 't1', branches: ['br1'], phone: '09xxxxxxxxx', status: 'active', createdAt: '2026-12-16 15:38' }
    ],
    branches: SEED_BRANCHES, teachers: SEED_TEACHERS, packages: PACKAGES,
    students, receipts, payments, reports, schedules, enrollments, sessionLogs: [], parentLinks: [], notifications: [],
    attendance: SEED_TEACHERS.map((t, i) => ({ id: 'a' + i, teacherId: t.id, month: T.slice(0, 7), off: i % 3, extra: i % 2, bonus: 0, deduction: 0, paid: false }))
  };
}

function normalizeStoreData(raw) {
  const seed = buildSeed();
  const source = (raw && typeof raw === 'object') ? raw : {};
  const data = Object.assign({}, seed, source);
  const TABLE_NAMES = ['users', 'branches', 'teachers', 'packages', 'students', 'receipts', 'payments', 'reports', 'schedules', 'attendance', 'sessionLogs', 'parentLinks', 'notifications'];
  for (const name of TABLE_NAMES) {
    if (!Array.isArray(data[name])) data[name] = seed[name] || [];
  }
  data.settings = Object.assign({}, seed.settings, source.settings || {});
  data.settings.alertDays = Number(data.settings.alertDays) || 9;
  data.settings.reportDays = Number(data.settings.reportDays) || 30;
  const toBoolSetting = v => !(v === false || v === 'false' || v === 0 || v === '0');
  data.settings.reminderFeeEnabled = toBoolSetting(data.settings.reminderFeeEnabled);
  data.settings.reminderReportEnabled = toBoolSetting(data.settings.reminderReportEnabled);
  data.settings.zaloWebhookUrl = (typeof safeUrl === 'function' ? safeUrl(data.settings.zaloWebhookUrl) : '') || '';
  data.users = data.users.map(u => ({
    ...u,
    teacherId: u.teacherId || null,
    branches: Array.isArray(u.branches) ? u.branches : (() => { try { return JSON.parse(u.branches || '[]'); } catch (e) { return []; } })()
  }));
  data.attendance = data.attendance.map(a => ({ ...a, paid: Boolean(Number(a.paid)) || a.paid === true || a.paid === 'true' }));

  /* Sửa các bản ghi học viên cũ bị thiếu/trùng id hoặc code để lookup và đồng bộ không bị lệch. */
  const seenStudentIds = new Set();
  let recoveredStudents = 0;
  data.students = data.students.map((s, idx) => {
    const out = { ...s };
    if (!out.id || seenStudentIds.has(String(out.id))) out.id = 's-recovered-' + (++recoveredStudents) + '-' + (idx + 1);
    seenStudentIds.add(String(out.id));
    if (!out.code) out.code = 'HV-RECOVER-' + String(idx + 1).padStart(4, '0');
    return out;
  });

  /* Migration: bản local cũ chưa có bảng enrollments (hoặc còn thiếu khoá cho một học viên).
     Tạo khoá đầu tiên từ chính dữ liệu học viên hiện tại để lịch sử/gia hạn có dữ liệu gốc đúng. */
  const studentIds = new Set(data.students.map(s => String(s.id)));
  data.schedules = data.schedules.map(sc => {
    let ids = sc.studentIds;
    if (typeof ids === 'string') { try { ids = JSON.parse(ids || '[]'); } catch (e) { ids = []; } }
    if (!Array.isArray(ids)) {
      const byTeacher = data.students.filter(s => s.teacherId === sc.teacherId);
      const preferred = byTeacher.filter(s => s.branchId === sc.branchId);
      ids = (preferred.length ? preferred : byTeacher).slice(0, 2).map(s => s.id);
    }
    return { ...sc, studentIds: ids.map(String).filter(id => studentIds.has(id)) };
  });
  data.sessionLogs = (Array.isArray(source.sessionLogs) ? source.sessionLogs : []).filter(x => x && studentIds.has(String(x.studentId)));
  data.parentLinks = (Array.isArray(source.parentLinks) ? source.parentLinks : [])
    .filter(x => x && x.token && studentIds.has(String(x.studentId)))
    .map(x => ({ ...x, revoked: x.revoked === true || x.revoked === 'true' || Number(x.revoked) === 1, viewCount: Number(x.viewCount) || 0 }));
  data.notifications = (Array.isArray(source.notifications) ? source.notifications : []).filter(x => x && studentIds.has(String(x.studentId)));
  let enrollments = Array.isArray(source.enrollments) ? source.enrollments.filter(e => e && studentIds.has(String(e.studentId))) : [];
  const haveByStudent = new Set(enrollments.map(e => String(e.studentId)));
  for (const s of data.students) {
    if (haveByStudent.has(String(s.id))) continue;
    const months = Number(s.courseMonths) || 3;
    const startDate = s.startDate || today();
    const renewalDate = s.renewalDate || addMonths(startDate, months);
    const endDate = s.endDate || addDays(renewalDate, -1);
    enrollments.push({
      id: 'en-' + s.id + '-1', studentId: s.id, code: (s.code || s.id) + '-1', months,
      startDate, endDate, renewalDate,
      fee: Number(s.fee) || 0, discount: Number(s.discount) || 0, paid: Number(s.paid) || 0,
      status: s.status || 'active', note: s.note || '', createdAt: s.createdAt || startDate
    });
    haveByStudent.add(String(s.id));
  }
  data.enrollments = enrollments;
  return data;
}

const store = {
  data: null,
  syncing: false,
  load() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        this.data = normalizeStoreData(JSON.parse(raw));
        this.saveLocal(); // lưu lại bản đã migration để lần mở sau không phải dựng lại
        return this.data;
      }
    } catch (e) { console.warn('Không đọc được DB local', e); }
    this.data = buildSeed();
    this.saveLocal();
    return this.data;
  },
  saveLocal() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(this.data)); } catch (e) { console.warn('Không lưu được DB local', e); }
  },
  async loadRemote(token) {
    if (!API_BASE || !token) return null;
    const res = await fetch(API_BASE + '/api/bootstrap', { headers: { Authorization: 'Bearer ' + token } });
    if (!res.ok) throw new Error('Bootstrap failed: ' + res.status);
    const remote = await res.json();
    this.data = normalizeStoreData(remote);
    this.saveLocal();
    return this.data;
  },
  save() {
    this.saveLocal();
    this.sync();
  },
  reset() { this.data = buildSeed(); this.save(); },
  table(name) { return (this.data && this.data[name]) || []; },
  find(name, fn) { return this.table(name).find(fn); },
  insert(name, row) { this.data[name].push(row); this.save(); return row; },
  update(name, id, patch) {
    if (!id) return null;
    const row = this.data[name].find(r => r.id === id);
    if (row) Object.assign(row, patch);
    this.save(); return row;
  },
  remove(name, id) { this.data[name] = this.data[name].filter(r => r.id !== id); this.save(); },
  sync() {
    if (!API_BASE) return;
    const token = typeof APP !== 'undefined' ? APP.token?.() : '';
    if (!token) return;
    fetch(API_BASE + '/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(this.data)
    }).then(res => {
      if (!res.ok) console.warn('Sync lỗi:', res.status);
    }).catch(err => console.warn('Sync thất bại:', err));
  }
};

function branchName(id) { const b = store.find('branches', r => r.id === id); return b ? b.name : '—'; }
function branchColor(id) { const b = store.find('branches', r => r.id === id); return b ? b.color : '#94a3b8'; }
function teacherName(id) { const t = store.find('teachers', r => r.id === id); return t ? t.name : '—'; }
function studentById(id) { return id ? store.find('students', r => r.id === id) : undefined; }
function receiptByStudent(id) { return store.table('receipts').filter(r => r.studentId === id).sort((a, b) => (b.issueDate || '').localeCompare(a.issueDate || ''))[0]; }
function reportsOf(id) { return store.table('reports').filter(r => r.studentId === id); }
function paymentsOf(id) { return store.table('payments').filter(p => p.studentId === id); }
function receiptsOf(id) { return store.table('receipts').filter(r => r.studentId === id).sort((a, b) => (b.issueDate || '').localeCompare(a.issueDate || '')); }
function enrollmentsOf(id) { return store.table('enrollments').filter(e => e.studentId === id); }
function latestEnrollmentOf(id) { return enrollmentsOf(id).sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))[0]; }
function studentsForSchedule(sc) {
  if (!sc) return [];
  const allowed = new Set(scoped('students').map(s => String(s.id)));
  const attached = (Array.isArray(sc.studentIds) ? sc.studentIds : []).map(studentById).filter(s => s && allowed.has(String(s.id)));
  if (attached.length) return attached;
  const byTeacherBranch = scoped('students').filter(s => s.teacherId === sc.teacherId && (!sc.branchId || s.branchId === sc.branchId));
  if (byTeacherBranch.length) return byTeacherBranch;
  return scoped('students').filter(s => s.teacherId === sc.teacherId);
}
function branchChip(id) {
  const b = store.find('branches', r => r.id === id);
  return `<span class="chip" style="background:${b?.color || '#94a3b8'}1a;color:${b?.color || '#475569'}">${h(branchName(id))}</span>`;
}

/* Lọc dữ liệu theo phạm vi của người dùng hiện tại:
   - admin: toàn bộ
   - manager: các cơ sở được giao
   - teacher: chỉ học viên/ca/báo cáo/lương của chính giáo viên đó */
function scoped(name) {
  const rows = store.table(name);
  const u = (typeof APP !== 'undefined' && APP.user) || null;
  if (!u || u.role === 'admin') return rows;

  if (u.role === 'teacher') {
    const tid = u.teacherId || null;
    if (!tid) return name === 'users' ? rows.filter(x => x.id === u.id) : (name === 'packages' ? rows : []);
    const ownTeacher = store.find('teachers', t => t.id === tid);
    const ownStudents = store.table('students').filter(s => s.teacherId === tid);
    const ownStudentIds = new Set(ownStudents.map(s => String(s.id)));
    const ownBranchIds = new Set([
      ownTeacher?.branchId,
      ...ownStudents.map(s => s.branchId),
      ...store.table('schedules').filter(sc => sc.teacherId === tid).map(sc => sc.branchId)
    ].filter(Boolean));
    switch (name) {
      case 'users': return rows.filter(x => x.id === u.id);
      case 'packages': return rows;
      case 'branches': return rows.filter(b => ownBranchIds.has(b.id));
      case 'teachers': return ownTeacher ? [ownTeacher] : [];
      case 'students': return ownStudents;
      case 'schedules': return rows.filter(r => r.teacherId === tid);
      case 'attendance': return rows.filter(r => r.teacherId === tid);
      case 'sessionLogs': return rows.filter(r => r.teacherId === tid || ownStudentIds.has(String(r.studentId)));
      case 'receipts':
      case 'payments':
      case 'enrollments': return rows.filter(r => ownStudentIds.has(String(r.studentId)));
      case 'reports': return rows.filter(r => r.teacherId === tid || ownStudentIds.has(String(r.studentId)));
      case 'parentLinks':
      case 'notifications': return rows.filter(r => ownStudentIds.has(String(r.studentId)));
      default: return [];
    }
  }

  const ids = new Set(u.branches || []);
  if (!ids.size) return name === 'users' ? rows.filter(x => x.id === u.id) : [];
  if (name === 'users') return rows.filter(x => x.id === u.id);
  if (name === 'packages') return rows;
  if (name === 'branches') return rows.filter(b => ids.has(b.id));
  if (name === 'teachers') return rows.filter(t => ids.has(t.branchId));
  if (name === 'schedules') return rows.filter(r => ids.has(r.branchId));
  if (name === 'attendance') return rows.filter(r => ids.has(store.find('teachers', t => t.id === r.teacherId)?.branchId));
  if (name === 'students') return rows.filter(r => ids.has(r.branchId));
  if (name === 'receipts') return rows.filter(r => ids.has(r.branchId) || ids.has(studentById(r.studentId)?.branchId));
  if (name === 'sessionLogs') return rows.filter(r => ids.has(r.branchId) || (!!r.studentId && ids.has(studentById(r.studentId)?.branchId)));
  if (['payments', 'reports', 'enrollments', 'parentLinks', 'notifications'].includes(name)) {
    return rows.filter(r => !!r.studentId && ids.has(studentById(r.studentId)?.branchId));
  }
  return [];
}

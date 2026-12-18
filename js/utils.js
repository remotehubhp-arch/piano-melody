/* Tiện ích chung */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function h(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* Mốc thời gian hiện tại theo múi giờ Việt Nam (UTC+7) */
function today() {
  const now = new Date();
  const utc7 = new Date(now.getTime() + (now.getTimezoneOffset() * 60000) + 7 * 3600000);
  return toISO(utc7);
}
function settings() { return (typeof store !== 'undefined' && store.data && store.data.settings) || {}; }
function dueSoonDays() { return Number(settings().alertDays) || 9; }
function reportCycleDays() { return Number(settings().reportDays) || 30; }

function fmtMoney(n, compact = false) {
  n = Number(n) || 0;
  if ((settings().currency || 'VND') === 'USD') {
    return '$' + (n / 25000).toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  if (compact) {
    if (n >= 1e9) return (n / 1e9).toFixed(1).replace('.', ',') + ' tỷ ₫';
    if (n >= 1e6) return (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 1).replace('.', ',') + ' tr ₫';
    if (n >= 1e3) return Math.round(n / 1e3) + ' nghìn ₫';
  }
  return n.toLocaleString('vi-VN') + ' ₫';
}

function fmtDate(iso, opts = {}) {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d)) return iso;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = d.getFullYear();
  const us = (settings().dateFormat || 'dd/mm/yyyy') === 'mm/dd/yyyy';
  if (opts.short) return us ? `${mm}/${dd}` : `${dd}/${mm}`;
  return us ? `${mm}/${dd}/${yy}` : `${dd}/${mm}/${yy}`;
}

function parseISO(iso) { return new Date(iso + 'T00:00:00'); }
function toISO(d) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function addDays(iso, days) { const d = parseISO(iso); d.setDate(d.getDate() + days); return toISO(d); }
function addMonths(iso, months) { const d = parseISO(iso); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + months); const last = new Date(d.getFullYear(), d.getMonth()+1, 0).getDate(); d.setDate(Math.min(day, last)); return toISO(d); }
function daysBetween(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000); }
function uid(prefix = 'id') { return prefix + '_' + Math.random().toString(36).slice(2, 9); }

function netFee(s) { return Math.max(0, Number(s?.fee || 0) - Number(s?.discount || 0)); }
function debtOf(s) { return Math.max(0, netFee(s) - Number(s?.paid || 0)); }
function isAdmin() { return typeof APP !== 'undefined' && APP.user?.role === 'admin'; }
function isTeacher() { return typeof APP !== 'undefined' && APP.user?.role === 'teacher'; }
function isManager() { return typeof APP !== 'undefined' && APP.user?.role === 'manager'; }
function roleLabel(role) {
  if (role === 'admin') return 'Quản trị viên';
  if (role === 'teacher') return 'Giáo viên';
  return 'Quản lý cơ sở';
}
function canAccessRoute(route) {
  const u = (typeof APP !== 'undefined' && APP.user) || null;
  if (!u) return false;
  if (u.role === 'admin') return true;
  if (u.role === 'teacher') return ['overview', 'students', 'results', 'schedule', 'salary', 'guide'].includes(route);
  return !['salary', 'users', 'settings'].includes(route); // manager
}

function safeUrl(value, allowRelative = false) {
  const s = String(value || '').trim();
  if (!s || s.startsWith('//')) return '';
  if (allowRelative && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) return s;
  if (!/^https?:\/\//i.test(s)) return '';
  try {
    const u = new URL(s);
    return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : '';
  } catch (e) { return ''; }
}

function nextCode(table, prefix, pad = 4) {
  const re = new RegExp('^' + prefix + '(\\d+)$');
  let max = 0;
  for (const row of store.table(table)) {
    const m = String(row.code || '').match(re);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return prefix + String(max + 1).padStart(pad, '0');
}

function addMonthsYM(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function monthLabel(ym) {
  const [y, m] = ym.split('-');
  return `T${Number(m)}/${y.slice(2)}`;
}
function timeToMinutes(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return NaN;
  const hh = Number(m[1]), mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return NaN;
  return hh * 60 + mm;
}
function slotDurationHours(sc) {
  const a = timeToMinutes(sc?.start), b = timeToMinutes(sc?.end);
  return Number.isFinite(a) && Number.isFinite(b) && b > a ? (b - a) / 60 : 1.5;
}
function scheduleDow(day) { return day === 8 ? 0 : Number(day) - 1; } // 2=T2 .. 7=T7, 8=CN -> JS getDay
function datesInMonth(ym, day) {
  const [y, m] = String(ym || '').split('-').map(Number);
  if (!y || !m) return [];
  const dow = scheduleDow(day);
  const last = new Date(y, m, 0).getDate();
  const out = [];
  for (let d = 1; d <= last; d++) {
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (parseISO(iso).getDay() === dow) out.push(iso);
  }
  return out;
}
function monthlyScheduleOccurrences(schedules, ym) {
  return (schedules || []).reduce((sum, sc) => sum + datesInMonth(ym, sc.day).length, 0);
}
function uploadToR2(file, onProgress) {
  if (!window.API_BASE) { toast('Chế độ local chưa cấu hình API — chưa upload được lên R2', 'error'); return Promise.reject(new Error('API_BASE chưa cấu hình')); }
  if (typeof APP === 'undefined' || !APP.token?.()) { toast('Cần đăng nhập qua Worker để upload R2', 'error'); return Promise.reject(new Error('Chưa đăng nhập Worker')); }
  if (!file) return Promise.reject(new Error('Thiếu file'));
  if (file.size > 10 * 1024 * 1024) { toast('File vượt quá 10MB', 'error'); return Promise.reject(new Error('File quá lớn')); }
  const mime = String(file.type || '');
  if (!/^(image\/|video\/|application\/pdf)/.test(mime)) { toast('Chỉ hỗ trợ ảnh, video hoặc PDF', 'error'); return Promise.reject(new Error('Định dạng không hỗ trợ')); }
  const form = new FormData();
  form.append('file', file);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', window.API_BASE + '/api/upload');
    xhr.setRequestHeader('Authorization', 'Bearer ' + APP.token());
    xhr.upload.onprogress = e => { if (e.lengthComputable && typeof onProgress === 'function') onProgress(Math.round(e.loaded / e.total * 100)); };
    xhr.onload = () => {
      let out = {};
      try { out = JSON.parse(xhr.responseText || '{}'); } catch (err) {}
      if (xhr.status >= 200 && xhr.status < 300 && out.ok) resolve(out);
      else { const msg = out.error || 'Upload thất bại (HTTP ' + xhr.status + ')'; toast(msg, 'error'); reject(new Error(msg)); }
    };
    xhr.onerror = () => { toast('Không kết nối được tới Worker để upload', 'error'); reject(new Error('Upload thất bại')); };
    xhr.send(form);
  });
}
/* Ô tiến trình upload nhỏ dùng chung cho form báo cáo / cài đặt */
function uploadProgressHtml(id) {
  return `<div id="${id}" hidden style="margin-top:8px"><div style="height:6px;border-radius:99px;background:#e2e8f0;overflow:hidden"><div class="up-bar" style="height:100%;width:0;background:#2563eb;transition:width .2s"></div></div><div class="up-label muted" style="font-size:11px;margin-top:4px">Đang tải lên… 0%</div></div>`;
}
function bindUploadProgress(root, wrapId, pct) {
  const wrap = document.getElementById(wrapId); if (!wrap) return;
  wrap.hidden = false;
  const bar = wrap.querySelector('.up-bar'), label = wrap.querySelector('.up-label');
  if (bar) bar.style.width = pct + '%';
  if (label) label.textContent = pct >= 100 ? 'Đã tải lên xong' : 'Đang tải lên… ' + pct + '%';
}

function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
  return (parts.length ? parts[0][0] : '?').toUpperCase();
}
const AVATAR_COLORS = [
  ['#fef3c7', '#b45309'], ['#dcfce7', '#15803d'], ['#dbeafe', '#1d4ed8'],
  ['#fce7f3', '#be185d'], ['#ede9fe', '#6d28d9'], ['#cffafe', '#0e7490']
];
function avatarStyle(name = '') {
  let sum = 0; for (const c of name) sum += c.charCodeAt(0);
  const [bg, fg] = AVATAR_COLORS[sum % AVATAR_COLORS.length];
  return `background:${bg};color:${fg}`;
}

function debounce(fn, ms = 200) {
  let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

function toast(message, type = 'success') {
  let host = $('#toast-host');
  if (!host) { host = document.createElement('div'); host.id = 'toast-host'; host.className = 'toast-host'; document.body.appendChild(host); }
  const el = document.createElement('div');
  el.className = 'toast' + (type === 'error' ? ' error' : '');
  el.innerHTML = icon(type === 'error' ? 'alert' : 'checkCircle') + `<span>${h(message)}</span>`;
  host.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(-6px)'; el.style.transition = '.2s'; setTimeout(() => el.remove(), 220); }, 2800);
}

function downloadText(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* QR thật bằng thư viện self-host (assets/vendor/qrcode.min.js). Nếu thư viện chưa tải được mới fallback mẫu trực quan. */
function fakeQrSvg(seed = 'PM') {
  let x = 0; for (const c of seed) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  const cells = [];
  for (let r = 0; r < 13; r++) for (let c = 0; c < 13; c++) {
    x = (x * 1664525 + 1013904223) >>> 0;
    if ((x >>> 8) % 100 < 46) cells.push(`<rect x="${c*2}" y="${r*2}" width="2" height="2"/>`);
  }
  const finder = (cx, cy) => `<rect x="${cx}" y="${cy}" width="6" height="6" fill="none" stroke="#0f172a" stroke-width="2"/><rect x="${cx+2}" y="${cy+2}" width="2" height="2"/>`;
  return `<svg viewBox="0 0 26 26" fill="#0f172a" shape-rendering="crispEdges">${cells.join('')}${finder(0,0)}${finder(20,0)}${finder(0,20)}</svg>`;
}
function qrSvg(text = 'PM') {
  try {
    if (typeof qrcode !== 'function') return fakeQrSvg(text);
    const qr = qrcode(0, 'M');
    qr.addData(String(text || 'Piano Melody'));
    qr.make();
    return qr.createSvgTag(4, 0);
  } catch (e) {
    console.warn('Không tạo được QR thật:', e);
    return fakeQrSvg(text);
  }
}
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
const BANK_BINS = {
  VIETCOMBANK: '970436', VCB: '970436', VIETINBANK: '970415', BIDV: '970418',
  AGRIBANK: '970405', TECHCOMBANK: '970407', TCB: '970407', MB: '970422', MBBANK: '970422',
  ACB: '970416', VPBANK: '970432', SACOMBANK: '970403', VIB: '970441', SHB: '970443',
  HDBANK: '970437', TPBANK: '970423', MSB: '970426', OCb: '970448', OCB: '970448', SEABANK: '970440'
};
function bankBin(name = '') {
  const key = stripAccents(name).toUpperCase().replace(/[^A-Z]/g, '');
  return BANK_BINS[key] || '970436';
}
function vietQrPayload({ bankName, account, amount, content, holder } = {}) {
  const f = (id, val) => `${id}${String(String(val).length).padStart(2, '0')}${val}`;
  const bin = bankBin(bankName || '');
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
async function captureElement(el) {
  if (!el || typeof window.html2canvas !== 'function') throw new Error('Thư viện chụp ảnh chưa sẵn sàng');
  if (document.fonts?.ready) await document.fonts.ready;
  return window.html2canvas(el, { backgroundColor: '#ffffff', scale: 2, useCORS: true, logging: false });
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function slugFileName(name) {
  return stripAccents(name || 'phieu').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'phieu';
}
async function copyElementImage(el, fallbackText, filename = 'phieu.png') {
  try {
    const canvas = await captureElement(el);
    const blob = await new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new Error('Không tạo được ảnh')), 'image/png'));
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('Clipboard ảnh không được hỗ trợ');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    toast('Đã sao chép ảnh phiếu, dán vào Zalo để gửi');
    return true;
  } catch (e) {
    console.warn('Sao chép ảnh thất bại, dùng phương án dự phòng:', e);
    if (fallbackText) copyText(fallbackText);
    try {
      const canvas = await captureElement(el);
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      if (blob) downloadBlob(blob, filename);
    } catch (_) {}
    toast('Không dán ảnh trực tiếp được: đã sao chép nội dung chữ và tải PNG dự phòng', 'error');
    return false;
  }
}
async function downloadElementPdf(el, title = 'Phieu') {
  const canvas = await captureElement(el);
  const JsPDF = window.jspdf?.jsPDF;
  if (!JsPDF) throw new Error('Thư viện PDF chưa sẵn sàng');
  const landscape = canvas.width >= canvas.height;
  const pdf = new JsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth(), pageH = pdf.internal.pageSize.getHeight();
  const maxW = pageW - 20, maxH = pageH - 20;
  const ratio = canvas.height / canvas.width;
  let imgW = maxW, imgH = imgW * ratio;
  if (imgH > maxH) { imgH = maxH; imgW = imgH / ratio; }
  const x = (pageW - imgW) / 2, y = (pageH - imgH) / 2;
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', x, y, imgW, imgH);
  pdf.save(slugFileName(title) + '.pdf');
  toast('Đã tải file PDF');
}

function statusOf(student, todayISO = today()) {
  const s = student;
  if (s.status === 'paused') return { key: 'paused', label: 'Tạm nghỉ', chip: 'chip-purple', icon: 'pause' };
  if (s.status === 'expired') return { key: 'expired', label: 'Hết hạn', chip: 'chip-red', icon: 'alert' };
  const debt = debtOf(s);
  if (debt > 0 && daysBetween(todayISO, s.renewalDate) < 0) return { key: 'overdue', label: 'Hết hạn', chip: 'chip-red', icon: 'alert' };
  if (debt > 0) return { key: 'partial', label: 'Đang học', chip: 'chip-green', icon: 'music' };
  return { key: 'active', label: 'Đã đóng đủ', chip: 'chip-green', icon: 'check' };
}

function feeStateOf(receipt, todayISO = today()) {
  const due = Number(receipt.total || 0) - Number(receipt.paid || 0);
  if (due <= 0) return { label: 'Đã đóng đủ', chip: 'chip-green', icon: 'checkCircle' };
  const overdue = daysBetween(todayISO, receipt.renewalDate) < 0;
  const soon = daysBetween(todayISO, receipt.renewalDate) <= dueSoonDays();
  if (overdue) return { label: 'Hết hạn chưa gia hạn', chip: 'chip-red', icon: 'alert' };
  if (soon) return { label: 'Sắp hết hạn', chip: 'chip-orange', icon: 'hourglass' };
  return { label: 'Đóng một phần', chip: 'chip-orange', icon: 'wallet' };
}

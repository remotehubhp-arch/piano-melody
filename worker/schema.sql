-- Piano Melody · D1 schema (SQLite)
-- Tên cột khớp với object trong js/data.js để đồng bộ đơn giản.
-- Tài khoản mặc định: admin / Admin@3647 (demo). Đổi mật khẩu khi triển khai thật.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, password TEXT NOT NULL,
  displayName TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'manager',
  teacherId TEXT, branches TEXT NOT NULL DEFAULT '[]', phone TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active', createdAt TEXT NOT NULL
);
-- Nếu database đã tồn tại từ bản trước, chạy thêm khi nâng cấp:
-- ALTER TABLE users ADD COLUMN teacherId TEXT;
CREATE TABLE IF NOT EXISTS branches (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, color TEXT NOT NULL DEFAULT '#2563EB'
);
CREATE TABLE IF NOT EXISTS teachers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '',
  branchId TEXT, unitPrice INTEGER NOT NULL DEFAULT 0, color TEXT NOT NULL DEFAULT '#E5E7EB'
);
CREATE TABLE IF NOT EXISTS packages (months INTEGER PRIMARY KEY, price INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  nickname TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', parentName TEXT NOT NULL DEFAULT '',
  branchId TEXT, teacherId TEXT, courseMonths INTEGER NOT NULL DEFAULT 3,
  startDate TEXT NOT NULL, endDate TEXT NOT NULL, renewalDate TEXT NOT NULL,
  fee INTEGER NOT NULL DEFAULT 0, discount INTEGER NOT NULL DEFAULT 0, paid INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active', method TEXT NOT NULL DEFAULT 'Chuyển khoản',
  paidDate TEXT, note TEXT NOT NULL DEFAULT '', createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS receipts (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, studentId TEXT NOT NULL,
  issueDate TEXT NOT NULL, renewalDate TEXT NOT NULL, total INTEGER NOT NULL DEFAULT 0,
  paid INTEGER NOT NULL DEFAULT 0, months INTEGER NOT NULL DEFAULT 3, branchId TEXT, note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY, studentId TEXT NOT NULL, receiptId TEXT, amount INTEGER NOT NULL DEFAULT 0,
  method TEXT NOT NULL DEFAULT 'Tiền mặt', paidAt TEXT NOT NULL, note TEXT NOT NULL DEFAULT ''
);
-- Nếu database đã tồn tại từ bản trước, chạy thêm khi nâng cấp:
-- ALTER TABLE payments ADD COLUMN receiptId TEXT;
CREATE TABLE IF NOT EXISTS enrollments (
  id TEXT PRIMARY KEY, studentId TEXT NOT NULL, code TEXT NOT NULL UNIQUE,
  months INTEGER NOT NULL DEFAULT 3, startDate TEXT NOT NULL, endDate TEXT NOT NULL,
  renewalDate TEXT NOT NULL, fee INTEGER NOT NULL DEFAULT 0, discount INTEGER NOT NULL DEFAULT 0,
  paid INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'active',
  note TEXT NOT NULL DEFAULT '', createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY, studentId TEXT NOT NULL, teacherId TEXT, rating INTEGER NOT NULL DEFAULT 5,
  note TEXT NOT NULL DEFAULT '', videoUrl TEXT NOT NULL DEFAULT '', reportDate TEXT NOT NULL,
  dueDate TEXT NOT NULL, sentAt TEXT, createdAt TEXT NOT NULL, parentViewedAt TEXT
);
-- Nếu database đã tồn tại từ bản trước, chạy thêm khi nâng cấp:
-- ALTER TABLE reports ADD COLUMN parentViewedAt TEXT;
CREATE TABLE IF NOT EXISTS schedules (
  id TEXT PRIMARY KEY, teacherId TEXT NOT NULL, branchId TEXT, day INTEGER NOT NULL,
  shift TEXT NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL, studentIds TEXT NOT NULL DEFAULT '[]'
);
-- Nếu database đã tồn tại từ bản trước, chạy thêm khi nâng cấp:
-- ALTER TABLE schedules ADD COLUMN studentIds TEXT NOT NULL DEFAULT '[]';
CREATE TABLE IF NOT EXISTS sessionLogs (
  id TEXT PRIMARY KEY, scheduleId TEXT NOT NULL, teacherId TEXT, branchId TEXT,
  date TEXT NOT NULL, start TEXT, end TEXT, studentId TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'present', note TEXT NOT NULL DEFAULT '',
  createdBy TEXT, createdAt TEXT, updatedAt TEXT
);
CREATE TABLE IF NOT EXISTS attendance (
  id TEXT PRIMARY KEY, teacherId TEXT NOT NULL, month TEXT NOT NULL,
  off INTEGER NOT NULL DEFAULT 0, extra INTEGER NOT NULL DEFAULT 0,
  bonus INTEGER NOT NULL DEFAULT 0, deduction INTEGER NOT NULL DEFAULT 0, paid INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS parentLinks (
  id TEXT PRIMARY KEY, studentId TEXT NOT NULL, token TEXT NOT NULL,
  createdAt TEXT, expiresAt TEXT, revoked INTEGER NOT NULL DEFAULT 0,
  lastViewedAt TEXT, viewCount INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY, type TEXT NOT NULL, studentId TEXT NOT NULL, studentName TEXT,
  branchName TEXT, channel TEXT, status TEXT, message TEXT, dedupeKey TEXT,
  sentAt TEXT, createdBy TEXT
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  expiresAt TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_students_branch ON students(branchId);
CREATE INDEX IF NOT EXISTS idx_receipts_student ON receipts(studentId);
CREATE INDEX IF NOT EXISTS idx_reports_student ON reports(studentId);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(paidAt);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(userId);
CREATE INDEX IF NOT EXISTS idx_sessionLogs_date ON sessionLogs(date);
CREATE INDEX IF NOT EXISTS idx_sessionLogs_teacher ON sessionLogs(teacherId, date);
CREATE INDEX IF NOT EXISTS idx_parentLinks_token ON parentLinks(token);
CREATE INDEX IF NOT EXISTS idx_notifications_student ON notifications(studentId, sentAt);

INSERT OR IGNORE INTO users (id, username, password, displayName, role, branches, phone, status, createdAt)
VALUES ('u1', 'admin', 'Admin@3647', 'Quản trị viên', 'admin', '[]', '', 'active', '2026-12-16 15:38');
INSERT OR IGNORE INTO branches (id, name, color) VALUES
  ('br1', 'Cơ sở Hoàng Điệu', '#2563EB'), ('br2', 'Cơ sở Thái Phiên', '#EF4444'),
  ('br3', 'Cơ sở Phan Châu Trinh', '#16A34A'), ('br4', 'Cơ sở Ngô Mây', '#F59E0B');

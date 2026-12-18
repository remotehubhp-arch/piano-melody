/* Song ngữ Việt – Anh cho các nhãn giao diện chính */
const I18N = {
  vi: {
    'nav.overview': 'Tổng quan', 'nav.students': 'Học viên', 'nav.fees': 'Học phí',
    'nav.results': 'Kết quả học tập', 'nav.schedule': 'Lịch giáo viên', 'nav.salary': 'Lương & chấm công',
    'nav.admin': 'Quản trị', 'nav.users': 'Người dùng', 'nav.settings': 'Cài đặt', 'nav.guide': 'Hướng dẫn',
    'common.register': 'Đăng ký học viên', 'common.search': 'Tìm học viên, tên ở nhà, số điện thoại...',
    'common.excel': 'Xuất Excel', 'common.pdf': 'Xuất PDF', 'common.all': 'Tất cả',
    'common.cancel': 'Huỷ', 'common.save': 'Lưu', 'common.add': 'Thêm', 'common.close': 'Đóng',
    'common.detail': 'Chi tiết', 'common.edit': 'Sửa', 'common.delete': 'Xóa', 'common.status': 'Trạng thái',
    'common.viewAll': 'Xem tất cả', 'common.month': 'Tháng', 'common.branch': 'Cơ sở', 'common.teacher': 'Giáo viên',
    'page.overview': 'Tổng quan', 'page.students': 'Học viên', 'page.fees': 'Học phí',
    'page.results': 'Kết quả học tập', 'page.schedule': 'Lịch giáo viên', 'page.salary': 'Lương & chấm công',
    'page.users': 'Người dùng', 'page.settings': 'Cài đặt', 'page.guide': 'Hướng dẫn',
    'stat.active': 'Học viên đang học', 'stat.revenue': 'Doanh thu', 'stat.paid': 'Học viên đã đóng đủ',
    'stat.debt': 'Học viên còn nợ', 'stat.due': 'Sắp phải nộp'
  },
  en: {
    'nav.overview': 'Overview', 'nav.students': 'Students', 'nav.fees': 'Tuition',
    'nav.results': 'Learning results', 'nav.schedule': 'Teacher schedule', 'nav.salary': 'Payroll & attendance',
    'nav.admin': 'Administration', 'nav.users': 'Users', 'nav.settings': 'Settings', 'nav.guide': 'Guide',
    'common.register': 'Enroll student', 'common.search': 'Search name, nickname, phone...',
    'common.excel': 'Export Excel', 'common.pdf': 'Export PDF', 'common.all': 'All',
    'common.cancel': 'Cancel', 'common.save': 'Save', 'common.add': 'Add', 'common.close': 'Close',
    'common.detail': 'Details', 'common.edit': 'Edit', 'common.delete': 'Delete', 'common.status': 'Status',
    'common.viewAll': 'View all', 'common.month': 'Month', 'common.branch': 'Branch', 'common.teacher': 'Teacher',
    'page.overview': 'Overview', 'page.students': 'Students', 'page.fees': 'Tuition',
    'page.results': 'Learning results', 'page.schedule': 'Teacher schedule', 'page.salary': 'Payroll & attendance',
    'page.users': 'Users', 'page.settings': 'Settings', 'page.guide': 'Guide',
    'stat.active': 'Active students', 'stat.revenue': 'Revenue', 'stat.paid': 'Fully paid',
    'stat.debt': 'Outstanding', 'stat.due': 'Due soon'
  }
};
let currentLang = 'vi';
function t(key) { return (I18N[currentLang] && I18N[currentLang][key]) || I18N.vi[key] || key; }
function setLang(lang) { currentLang = lang === 'en' ? 'en' : 'vi'; try { localStorage.setItem('piano_lang', currentLang); } catch (e) {} }
function getLang() { try { currentLang = localStorage.getItem('piano_lang') || 'vi'; } catch (e) {} return currentLang; }

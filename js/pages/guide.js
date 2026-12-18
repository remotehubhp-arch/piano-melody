window.PAGES = window.PAGES || {};

PAGES.guide = {
  title: () => t('page.guide'),
  render() {
    const features = [
      ['Ghi danh học viên', 'Đăng ký tên, tên ở nhà, số điện thoại phụ huynh. Chọn khoá 1–12 tháng, tự tính ngày kết thúc và ngày tái đóng. Học phí tự điền theo bảng giá, hỗ trợ giảm giá. Gia hạn đúng ngày tái đóng, tạm nghỉ dời ngày kết thúc.'],
      ['Học phí & phiếu ghi danh', 'Thu nhiều lần bằng tiền mặt hoặc chuyển khoản, theo dõi công nợ. Xuất phiếu PDF có mã QR VietQR đúng số tiền, gửi Zalo / sao chép ảnh / nội dung. Lọc phiếu còn nợ, sắp hết hạn, hết hạn chưa gia hạn.'],
      ['Kết quả học tập', 'Giáo viên đánh giá 1–5 sao kèm nhận xét, lưu link video. Phiếu báo cáo có mã QR mở video. Đếm ngược 30 ngày, cảnh báo sắm hạn và quá hạn, gửi Zalo rồi tự đánh dấu đã gửi.'],
      ['Nhiều cơ sở', 'Xem học viên theo từng cơ sở bằng thẻ cơ sở, cảnh báo theo số ngày tự đặt, tổng quan học viên / doanh thu / đã đóng / còn nợ toàn hệ thống.'],
      ['Giáo viên & lương', 'Lịch thứ 2–chủ nhật, chia sáng / chiều / tối. Chấm công ca nghỉ, dạy thêm, thưởng, khấu trừ. Tính lương theo số ca × đơn giá, chốt khi đã trả.'],
      ['Báo cáo & hệ thống', 'Biểu đồ doanh thu 6 tháng theo cơ sở, xuất Excel/PDF mọi danh sách. Phân quyền quản trị viên và quản lý cơ sở. Song ngữ Việt – Anh, đổi tiền tệ và kiểu ngày.']
    ];
    return `
      <div class="page-head"><div><h1>Hướng dẫn sử dụng</h1><p>Mọi thứ bạn cần để quản lý lớp học piano trên webapp.</p></div><span class="chip chip-red">Mới</span></div>
      <div class="grid-2">
        <div class="card"><div class="card-head"><h2>${icon('sparkles')} Bắt đầu nhanh</h2></div><div class="card-body">
          <div class="mini-list">
            <div class="mini-item"><span class="icon-box tint-blue">1</span><div class="t"><strong>Đăng nhập</strong><span>Dùng tài khoản <b>admin</b> / <b>Admin@3647</b> để vào chế độ quản trị viên.</span></div></div>
            <div class="mini-item"><span class="icon-box tint-green">2</span><div class="t"><strong>Đăng ký học viên</strong><span>Nhấn nút “Đăng ký học viên” ở thanh trên cùng, chọn khoá 1–12 tháng.</span></div></div>
            <div class="mini-item"><span class="icon-box tint-orange">3</span><div class="t"><strong>Thu học phí & xuất phiếu</strong><span>Vào Học phí → ghi nhận thu → mở phiếu → tải PDF hoặc gửi Zalo.</span></div></div>
            <div class="mini-item"><span class="icon-box tint-purple">4</span><div class="t"><strong>Báo cáo học tập</strong><span>Vào Kết quả học tập → thêm báo cáo 1–5 sao kèm video → gửi phụ huynh.</span></div></div>
          </div></div></div>
        <div class="card"><div class="card-head"><h2>${icon('book')} Chức năng chính</h2></div><div class="card-body">
          ${features.map((f, i) => `<details style="border-bottom:1px solid #f1f5f9;padding:9px 0" ${i === 0 ? 'open' : ''}><summary style="cursor:pointer;font-weight:600;font-size:13px">${f[0]}</summary><p style="font-size:12.5px;color:#475569;margin:8px 0 2px">${f[1]}</p></details>`).join('')}
        </div></div>
      </div>

      <div class="grid-2">
        <div class="card"><div class="card-head"><h2>${icon('download')} Cài đặt PWA lên thiết bị</h2></div><div class="card-body">
          <p class="muted" style="font-size:12.5px;margin-top:0">Webapp hỗ trợ cài như ứng dụng, dùng offline và gửi thông báo nhắc phí.</p>
          <div class="mini-list">
            <div class="mini-item"><span class="icon-box tint-blue">${icon('globe')}</span><div class="t"><strong>Android / Chrome</strong><span>Mở webapp → menu ⋮ → “Cài đặt ứng dụng” → Xác nhận.</span></div></div>
            <div class="mini-item"><span class="icon-box tint-purple">${icon('phone')}</span><div class="t"><strong>iPhone / Safari</strong><span>Nút Chia → “Thêm vào màn hình chính” → Thêm.</span></div></div>
            <div class="mini-item"><span class="icon-box tint-green">${icon('briefcase')}</span><div class="t"><strong>Máy tính</strong><span>Biểu tượng cài đặt trên thanh địa chỉ Chrome/Edge → Cài đặt.</span></div></div>
          </div>
          <button class="btn btn-primary" id="install-pwa" style="margin-top:14px">${icon('download')} Cài đặt ngay</button>
        </div></div>
        <div class="card"><div class="card-head"><h2>${icon('info')} Phím tắt & dữ liệu</h2></div><div class="card-body">
          <div class="kv-row" style="grid-template-columns:150px 1fr"><span>Tìm kiếm nhanh</span><strong>Ctrl / ⌘ + K</strong></div>
          <div class="kv-row" style="grid-template-columns:150px 1fr"><span>Đóng hộp thoại</span><strong>Esc</strong></div>
          <div class="kv-row" style="grid-template-columns:150px 1fr"><span>Lưu dữ liệu</span><strong>Tự động trên thiết bị (D1 khi triển khai Cloudflare)</strong></div>
          <div class="kv-row" style="grid-template-columns:150px 1fr"><span>Ảnh & file đính kèm</span><strong>Cloudflare R2</strong></div>
          <button class="btn btn-outline" id="reset-demo" style="margin-top:16px">${icon('refresh')} Khôi phục dữ liệu mẫu</button>
        </div></div>
      </div>

      <div class="card"><div class="card-head"><h2>${icon('book')} Kiểu chữ tiếng Việt</h2></div><div class="card-body">
        <p class="muted" style="font-size:12.5px;margin-top:0">Font Be Vietnam Pro, chỉ nạp các weight 400 / 500 / 600 / 700. Chữ thường tối đa 700 — không dùng 800 vì dấu chấm chữ “i” dính sát thân chữ, dễ đọc nhầm thành “l”. Mẫu kiểm tra:</p>
        <div class="specimen"><div class="line-14">IiLl 1lI |; — 14px / 700 · dấu chấm i tách rời thân chữ</div>
          <div class="line-24" style="margin-top:12px">IiLl 1lI |; — 24px / 700</div></div>
        <p class="specimen-note">Không dùng letter-spacing hay OpenType feature để vá lỗi. Nhấn mạnh bằng 700 + tăng cỡ chữ hoặc đổi màu.</p>
      </div></div>`;
  },

  mount(root) {
    $('#reset-demo', root).onclick = () => confirmModal('Khôi phục toàn bộ dữ liệu mẫu? Mọi thay đổi sẽ bị xóa.', () => { store.reset(); toast('Đã khôi phục dữ liệu mẫu'); APP.rerender(); });
    $('#install-pwa', root).onclick = () => {
      if (window.deferredPrompt) { window.deferredPrompt.prompt(); window.deferredPrompt = null; }
      else toast('Trình duyệt chưa sẵn sàng. Dùng menu “Cài đặt ứng dụng”.', 'error');
    };
  }
};

# UI Design — Piano Melody v1.0

> File thiết kế sống. Mỗi khi thay đổi giao diện/component/icon/router, cập nhật mục
> **Lịch sử thay đổi** ở cuối file. Nguồn tham khảo: `chuc_nang.txt` + 13 ảnh mockup
> trong thư mục gốc (dashboard, học viên, đăng ký, học phí, phiếu ghi danh, kết quả,
> phiếu báo cáo, lịch giáo viên, lương, người dùng, cài đặt, mobile).

## 1. Nguyên tắc thiết kế

- **Thân thiện, nhiều thông tin nhưng không chật.** Nền xanh nhạt, thẻ trắng, bo góc 14px, bóng mờ.
- **Một điểm nhấn xanh dương** (`#2563EB`) cho hành động chính, trạng thái active, biểu đồ.
- **Màu ngữ nghĩa** cho trạng thái: xanh = đủ/đúng hạn, vàng = sắp hạn, đỏ = quá hạn/nợ, tím = tạm nghỉ, xanh dương = thông tin.
- **Icon căn giữa tuyệt đối.** Mọi icon là `<span class="icon">` có `display:inline-flex; align-items:center; justify-content:center; width/height cố định`; icon trong ô màu dùng `.icon-box { display:grid; place-items:center }`. Không dùng `vertical-align` đơn lẻ hay margin chếch để "dán" icon.
- **Chữ tiếng Việt:** Be Vietnam Pro, **chỉ 400/500/600/700**. Không dùng 800 cho chữ thường (dấu chấm "i" dính thân chữ → đọc nhầm thành "l"). Nhấn mạnh = 700 + tăng cỡ hoặc đổi màu. Không vá bằng letter-spacing/OpenType.

## 2. Design tokens

| Nhóm | Token | Giá trị | Dùng cho |
|---|---|---|---|
| Nền | `--bg` | `#f6f8fc` | Nền trang (kèm gradient nhẹ) |
| Bề mặt | `--surface` | `#ffffff` | Thẻ, bảng, modal |
| Viền | `--border` | `#e6ebf2` | Viền thẻ/ô input |
| Chữ | `--text` / `--text-2` / `--text-3` | `#0f172a` / `#475569` / `#94a3b8` | Tiêu đề / nội dung / nhãn mờ |
| Chính | `--primary` | `#2563EB` | Nút, nav active, link |
| Tốt | `--success` | `#16A34A` | Đã thu, còn hạn |
| Cảnh báo | `--warning` | `#D97706` | Sắp hết hạn |
| Nguy hiểm | `--danger` | `#DC2626` | Còn nợ, quá hạn |
| Tím | `--purple` | `#7C3AED` | Bảo lưu, báo cáo |
| Bo góc | `--radius` / `--radius-sm` | `14px` / `9px` | Thẻ / nút, input |
| Bóng | `--shadow` | `0 1px 2px … , 0 6px 18px …` | Thẻ nổi nhẹ |

### Typography

| Vai trò | Cỡ | Weight |
|---|---|---|
| Tiêu đề trang | 22px | 700 |
| Giá trị stat | 22px (19px nếu dài) | 700 |
| Tiêu đề thẻ | 14px | 700 |
| Chữ thường / nhãn | 12–13.5px | 400 / 500 / 600 |
| Tiêu đề bảng | 10.5px, uppercase, letter-spacing .06em | 700 |
| Chips | 11px | 600 |

Font được **self-host** tại `assets/fonts/` (4 weight × 2 tập vi/latin). Không tải weight 800.
Mẫu kiểm tra chấm "i": `IiLl 1lI |;` ở 14px và 24px, weight 700 — xem tab **Hướng dẫn → Kiểu chữ tiếng Việt**.

## 3. Layout & responsive

- Desktop ≥1360px: sidebar 236px cố định + main; stat 5 cột; cơ sở 4 cột; biểu đồ 2 cột.
- 1100–1360px: stat 3 cột; cơ sở 2 cột; ẩn meta người dùng.
- 900–1100px: sidebar thu còn 72px (chỉ icon); ẩn nhãn nav.
- ≤768px: sidebar thành drawer (`#menu-btn`), **bottom-nav** 5 mục + FAB màu xanh; stat 2 cột; mọi grid về 1 cột; bảng cuộn ngang; modal tràn xuống dạng sheet bo góc trên; padding bottom 96px để không bị bottom-nav che.
- ≤420px: stat 2 cột chặt hơn; form 1 cột; duration 3 cột/hàng.
- Safe-area: `env(safe-area-inset-bottom)` cho bottom-nav trên iPhone.

## 4. Cấu trúc điều hướng (router)

Hash router, không reload trang: `#/overview`, `#/students`, `#/fees`, `#/results`,
`#/schedule`, `#/salary`, `#/users`, `#/settings`, `#/guide`.
Route công khai riêng **`#/parent/:token`** (không qua đăng nhập quản trị, xem Mục 9 ROADMAP).

- Sidebar nhóm **Chức năng** (6 mục, có badge đếm) và **Quản trị** (3 mục).
- Thanh trên: tìm kiếm toàn cục (`Ctrl/⌘ + K` → focus; Enter → sang Học viên với từ khóa), nút "Đăng ký học viên", VI/EN, làm mới, thông báo (48), avatar người dùng (click → đăng xuất).
- Mobile: bottom-nav gồm Tổng quan / Học viên / **+** / Học phí / Kết quả.

## 5. Component chính

| Component | Đặc tả |
|---|---|
| `.stat-card` | icon ô màu 30px, nhãn 12.5px, giá trị 22px/700, chân thấm dạng thanh ngang màu theo ngữ nghĩa |
| `.branch-card` | viền trên `dashed` màu cơ sở; 4 số: Học viên / Doanh thu / Đến hạn / Còn nợ (đỏ) |
| `.chip` | bo 999px, nền nhạt + chữ đậm, kèm icon 12px căn giữa |
| `.data` table | thead nhạt, uppercase 10.5px; row hover `#fafcff`; cột tiền `tabular-nums`; avatar initials 30px vuông bo 9px |
| `.modal` | backdrop mờ + blur; head/body(scroll)/foot. **Quy tắc: form/modal nhiều nội dung dùng `.drawer` — panel sát phải, full chiều cao viewport, chỉ body cuộn** (đăng ký học viên, hồ sơ, phiếu ghi danh, phiếu báo cáo). Modal ngắn (xác nhận, chấm công, thêm ca…) vẫn căn giữa. Mobile: drawer chiếm toàn màn; ESC/click nền đóng |
| `.paper-modal` | phiếu A4 thu nhỏ: logo, tên trung tâm, mã phiếu, trạng thái, bảng `kv-row`, QR VietQR |
| `.report-card` | nền tím nhạt; bảng đánh giá 7 tiêu chí + thang 5 sao + QR video + lời cảm ơn |
| `.schedule-grid` | 7 cột ngày × 3 hàng buổi (Sáng/Chiều/Tối); slot có viền trái màu giáo viên |
| `.toast` | góc phải trên, tự ẩn sau 2.8s |
| `.user-menu` | menu thả xuống từ chip người dùng: hover/click mở, hover bridge + trễ đóng 450ms; mục Thông tin tài khoản / Đổi mật khẩu / Cài đặt / Đăng xuất |
| Thẻ giáo viên | Trong tab Giáo viên: avatar màu theo giáo viên, số học viên phụ trách, chip tài khoản đã gắn hoặc nút “Tạo tài khoản”, nút Sửa/Xóa (ẩn với giáo viên) |
| Lịch sử giao dịch | Trong hồ sơ học viên (ẩn với giáo viên): từng khoản thu kèm mã phiếu; nút sửa/hủy tính lại phiếu–khoá–học viên; nút Xóa học viên nằm ở footer trái của drawer |
| Kích cỡ modal | `modalHead(..., size)` được truyền sang `.modal` qua `pendingSize`: `xs` 420px (confirm), `sm` 520px (form ngắn), mặc định 920px, `drawer` 680px (phiếu 980px) |
| Cổng phụ huynh | `#parent-page`: thẻ hồ sơ học viên, lịch cố định, khối học phí (đã đóng/còn lại), danh sách báo cáo có nút “Xác nhận đã xem” → chip “Phụ huynh đã xem dd/mm/yyyy”; link/token hết hạn hoặc bị thu hồi hiện thông báo lỗi thân thiện |
| Trung tâm nhắc | Drawer từ chuông thông báo hoặc Cài đặt → Nhắc tự động: danh sách nhắc đến hạn kèm nút Gửi nhắc (đã gửi hôm nay → chip xanh, không gửi trùng), phía dưới là lịch sử `notifications` với trạng thái Đã gửi/Thất bại/Đã sao chép |

## 6. Đặc tả từng trang

1. **Tổng quan** — lời chào + ngày + số học viên; 5 stat; 4 thẻ cơ sở; biểu đồ cột chồng doanh thu 6 tháng; donut học viên theo cơ sở; 3 danh sách ngắn (sắp đóng phí / đến hạn báo cáo / hoạt động gần đây).
2. **Học viên** — chip lọc cơ sở + tìm kiếm + lọc trạng thái/học phí/giáo viên; bảng 9 cột; click dòng mở hồ sơ; nút đăng ký.
3. **Đăng ký học viên (modal)** — thông tin học viên; chọn 1–12 tháng (tự tính ngày kết thúc & tái đóng); học phí tự điền, giảm giá, thu ngay; tổng hợp "Phải thu / Thu ngay / Còn nợ"; lưu → mở phiếu.
4. **Học phí** — 4 stat; chip Tất cả / Còn nợ / Sắp hết hạn / Hết hạn chưa gia hạn; bảng phiếu; ghi nhận thu; phiếu ghi danh + 5 thao tác (PDF, Zalo, ảnh, chữ, in).
5. **Kết quả học tập** — 4 stat; tab Đếm ngược / Lịch sử; thanh đếm ngược 30 ngày; thêm báo cáo 1–5 sao + video; phiếu báo cáo; đánh dấu đã gửi.
6. **Lịch giáo viên** — tab Lịch tuần / Giáo viên; lưới Thứ 2–CN × Sáng/Chiều/Tối; thêm ca dạy. Mỗi ca gắn danh sách học viên (checkbox theo cơ sở trong form ca, ô lịch hiện số học viên); nút **Điểm danh** mở drawer điểm danh theo ngày (Có mặt / Nghỉ có phép / Nghỉ không phép / Dạy bù + ghi chú, lưu `sessionLogs`).
7. **Lương & chấm công** — 4 stat; bảng lương theo tháng: số buổi trong tháng (buổi đã điểm danh tính theo thực tế Có mặt/Dạy bù, chưa điểm danh theo lịch) × đơn giá + thưởng − khấu trừ; dòng tổng; chấm công & đánh dấu đã trả. Với tài khoản giáo viên, trang đổi tên thành “Lương của tôi”, chỉ hiện phiếu cá nhân và không có nút sửa chấm công.
8. **Người dùng** — phân quyền admin/quản lý cơ sở/giáo viên; tài khoản giáo viên gắn với một giáo viên trong danh mục, mỗi giáo viên tối đa một tài khoản; thêm/sửa/xóa (admin không xóa được).
9. **Cài đặt** — 9 nhóm: thông tin trung tâm (kèm ô tải logo/favicon lên R2 có thanh tiến trình), tài khoản nhận học phí, bảng giá & nhắc nhở, phiếu báo cáo, cơ sở, **nhắc tự động** (bật/tắt nhắc phí & báo cáo, webhook Zalo, mở trung tâm nhắc), sao lưu & dữ liệu (backup JSON/khôi phục/nhập CSV có xem trước), ngôn ngữ & định dạng. Form báo cáo học tập cũng tải video/ảnh đàn lên R2.
10. **Hướng dẫn** — chức năng theo `chuc_nang.txt`, phím tắt, cài PWA, mẫu kiểu chữ.

## 7. PWA & dữ liệu

- `manifest.webmanifest` + `sw.js` (cache-first asset, network-first navigation, offline fallback). Icon 192/512/maskable do `scripts/make_icons.py` tạo từ logo.
- Chế độ local: `localStorage` (`piano_melody_db_v2`). Khi `window.API_BASE` được cấu hình, `store.sync()` đẩy dữ liệu lên Worker.
- Cloudflare: D1 lưu bảng (xem `worker/schema.sql`), R2 lưu ảnh/PDF/video (`/api/upload`).
- Đăng nhập mặc định `admin` / `Admin@3647`.

### Logo bản quyền

- Chọn **Concept 4 — The Precision Monogram** từ bộ `D:\AppHP\central-skills\Logo macxa`
  (đây là phương án được tài liệu thiết kế Macxa chính thức dùng cho favicon và dòng bản quyền).
- File: `assets/copyright/macxa-mark.svg` (mark vuông, dùng ở cỡ 15px) và
  `assets/copyright/macxa-logo.svg` (lockup đầy đủ MACXA / GROUP CLOUD).
- Vị trí: dòng “Bản quyền © 2026 · Macxa Group Cloud” ở chân sidebar và dưới form đăng nhập.
- Logo nhận diện của app (nốt nhạc Piano Melody) giữ nguyên ở header/favicon; mark Macxa chỉ là
  dấu bản quyền nhà phát triển, không thay thế brand của ứng dụng.

## 8. Lịch sử thay đổi

- **v1.0 (2026-12-16)** — Dựng webapp theo `chuc_nang.txt` + mockup. Router hash, 9 trang, modal đăng ký/phiếu/báo cáo/chấm công, PWA, self-host Be Vietnam Pro 400/500/600/700, D1 schema + R2 worker, PM2 `ecosystem.config.js`.
- **v1.1 (review sau build)** — Sửa dữ liệu mẫu để có học viên sắp hết hạn và đúng thứ tự active → tạm nghỉ → đã nghỉ; initials 2 chữ (TA/GA/TB); bỏ viền mặc định của link “Xem tất cả”; ổn định scroll khi đổi route; gán lại sự kiện cho bảng sau render (học viên/học phí/kết quả); “Đăng ký & xem phiếu” luôn mở phiếu sau khi lưu; rút gọn nhãn giá gói (800k/1,6tr/…); bump SW cache v2. Kiểm tra mẫu `IiLl 1lI |;` ở 14px/24px weight 700: dấu chấm i tách rời thân chữ, không có phần tử nào dùng 800.
- **v1.2 (đúng quy tắc modal)** — Đổi các modal/form nhiều nội dung sang panel phải full chiều cao (`.drawer`): đăng ký học viên, hồ sơ học viên, phiếu ghi danh, form báo cáo, phiếu báo cáo. Modal ngắn vẫn căn giữa. Mobile: drawer phủ toàn màn; in ấn bỏ hiệu ứng. Bump SW cache v3.
- **v1.3 (central-skills)** — Thêm logo bản quyền Macxa Concept 4 vào chân sidebar/form đăng nhập; thay `confirm()` đăng xuất bằng confirm modal tùy biến theo skill `vietnamese-data-ux`; bump SW cache v4. Brand Piano Melody giữ nguyên.
- **v1.4 (sửa menu & kích cỡ modal)** — Chip người dùng có menu thả xuống (Thông tin tài khoản / Đổi mật khẩu / Cài đặt / Đăng xuất) với hover bridge và trễ đóng 450ms; thêm modal profile & đổi mật khẩu; `modalHead(..., size)` giờ truyền được kích cỡ sang `.modal` (`xs` 420px cho confirm, `sm` 520px cho form ngắn) — trước đó tham số này bị bỏ qua khiến confirm phình to 920px; bump SW cache v5.
- **v1.5 (P0 + cổng giáo viên)** — Hoàn thiện lịch sử khoá `enrollments` (migration cho dữ liệu local cũ, gia hạn luôn bắt đầu đúng ngày tái đóng và chặn trùng thời gian, bảo lưu cộng ngày vào cả học viên lẫn khoá hiện tại); mốc thời gian theo GMT+7 và áp dụng thật `alertDays`/`reportDays`/`currency`/`dateFormat`; khóa phạm vi theo vai trò ở cả UI lẫn Worker (`scoped()`/`/api/bootstrap`/`/api/sync`): quản lý cơ sở chỉ thấy cơ sở được giao, giáo viên (`role: 'teacher'`, gắn `teacherId`) chỉ thấy học viên mình phụ trách, lịch của mình, được viết báo cáo cho lớp mình và xem lương cá nhân dạng chỉ đọc; chặn route/nút quản trị tương ứng; sửa lỗi cộng ngày gấp đôi khi bảo lưu; bump SW cache v16.
- **v1.6 (ROADMAP Mục 2–5)** — CRUD giáo viên trong tab Giáo viên kèm tạo tài khoản nhanh và chặn xóa khi còn ràng buộc; lịch sử giao dịch trong hồ sơ học viên với sửa/hủy khoản thu (tính lại phiếu–khoá–học viên, gắn `receiptId` cho khoản thu mới) và xóa học viên có xác nhận; QR thật self-host (VietQR có CRC đồng bộ UI/Worker, QR video), sao chép ảnh phiếu PNG để dán Zalo (fallback nội dung chữ + tải PNG), xuất PDF thật bằng jsPDF; mục Cài đặt “Sao lưu & dữ liệu” gồm backup JSON, khôi phục có kiểm tra/xác nhận, CSV mẫu và nhập học viên từ CSV có xem trước lỗi từng dòng; bump SW cache v18.
- **v1.7 (ROADMAP Mục 6–8)** — Gắn học viên vào ca (`schedules.studentIds`, checkbox theo cơ sở trong form ca, số học viên trên ô lịch, migration cho dữ liệu cũ); drawer **Điểm danh buổi học** theo ngày với 4 trạng thái + ghi chú lưu vào `sessionLogs` (phân quyền giáo viên/quản lý ở cả UI lẫn Worker, Worker tự bổ sung cột/bảng D1 thiếu); lương tháng tính theo số buổi trong tháng — buổi đã điểm danh theo thực tế (Có mặt/Dạy bù), chưa điểm danh theo lịch — hiển thị “lịch X · điểm danh a/b buổi”, form chấm công nêu số buổi thực dạy; upload R2 từ giao diện qua `uploadToR2()` (XHR tiến trình, chặn >10MB/sai MIME) gắn vào Cài đặt (logo/favicon) và form báo cáo (video/ảnh đàn), chế độ local báo lỗi thân thiện; xóa học viên/giáo viên xử lý luôn `sessionLogs`; bump SW cache v20.
- **v1.8 (ROADMAP Mục 9 + 12)** — Cổng phụ huynh công khai `#/parent/:token` (chỉ đọc: lịch học, học phí đã đóng/còn lại, báo cáo kèm video; nút xác nhận đã xem ghi `reports.parentViewedAt`); link tạo/thu hồi trong hồ sơ học viên kèm QR + hạn 7/30/90/365 ngày, bảng `parentLinks`, endpoint Worker `GET /api/parent/:token` + `POST .../view` không cần session quản trị; trung tâm nhắc tự động (drawer từ chuông/Cài đặt): sinh nhắc học phí theo `alertDays` + báo cáo theo `reportDays`, gửi qua webhook Zalo OA nếu cấu hình (chưa có thì sao chép nội dung dán Zalo), chống trùng/ngày, lưu lịch sử `notifications` (sent/failed/copied); mục Cài đặt → Nhắc tự động; xóa học viên xóa kèm link/lịch sử nhắc; bump SW cache v21, precache `js/parent.js` + `js/reminders.js`.

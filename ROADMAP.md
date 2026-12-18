# Kế hoạch phát triển — Piano Melody

> Cập nhật lần cuối: 18/12/2026  
> Ký hiệu: ✅ Đã hoàn thành · 🟡 Đã có một phần · ⬜ Chưa triển khai

---

## 0. Tình trạng tổng quan

| Nhóm chức năng | Trạng thái | Ghi chú |
|---|---|---|
| Ghi danh học viên, chọn khoá 1–12 tháng, tự tính ngày kết thúc/tái đóng | ✅ | Có bảng giá, giảm giá, thu ngay |
| Gia hạn khoá, chặn trùng thời gian, lịch sử khoá (`enrollments`) | ✅ | Gia hạn bắt đầu đúng ngày tái đóng |
| Tạm nghỉ / bảo lưu, tự dời ngày kết thúc và tái đóng | ✅ | Cập nhật đồng bộ học viên + khoá hiện tại |
| Học phí, công nợ, thu nhiều lần, phiếu ghi danh | ✅ | QR VietQR thật, PDF thật, sao chép ảnh PNG/nội dung để dán/gửi Zalo (Mục 4) |
| Kết quả học tập, đánh giá 1–5 sao, đếm ngược, phiếu báo cáo | ✅ | QR mở video thật, PDF thật; gửi Zalo bằng ảnh/nội dung sao chép (chưa gửi tự động qua Zalo OA — Mục 12) |
| Tổng quan đa cơ sở, biểu đồ doanh thu, cảnh báo đến hạn | ✅ | Đã áp dụng `alertDays` và chu kỳ báo cáo từ Cài đặt |
| Lịch giáo viên theo tuần (Sáng/Chiều/Tối), thêm/sửa/xóa ca | ✅ | Đã gắn học viên vào từng ca (`studentIds`) và điểm danh buổi học (Mục 6) |
| Lương & chấm công theo tháng | ✅ | Tính theo buổi trong tháng: buổi đã điểm danh theo thực tế, chưa điểm danh theo lịch (Mục 7) |
| Phân quyền Admin / Quản lý cơ sở / Giáo viên + khóa phạm vi phía Worker | ✅ | Chi tiết ở Mục 1 |
| Cài đặt trung tâm, bảng giá, ngân hàng, cơ sở, ngôn ngữ/tiền tệ/ngày | ✅ | Các cài đặt đã có hiệu lực trên giao diện |
| Song ngữ Việt–Anh | 🟡 | Điều hướng/chrome chính đã dịch; nhiều nhãn bảng/modal/chip vẫn tiếng Việt (Mục 10) |
| PWA cài đặt/offline/cache | ✅ | Service Worker hiện ở v20, đã precache thư viện QR/html2canvas/jsPDF |
| Backend Cloudflare Worker (auth, session, bootstrap, sync, upload endpoint) | 🟡 | QR/upload R2 đã nối từ giao diện; cần Worker thật có D1 `sessionLogs` + cột `schedules.studentIds` và biến `R2_PUBLIC_BASE` để có link công khai |
| Logo Piano Melody + logo bản quyền Macxa Concept 4 | ✅ | Brand app giữ nguyên; mark Macxa đặt ở chân sidebar/form đăng nhập |

---

## Giai đoạn 1 — Vận hành lõi còn thiếu (Ưu tiên cao)

### 1. ✅ Tài khoản & Cổng riêng cho Giáo viên (`role: 'teacher'`) — Đã hoàn thành

- **Dữ liệu & Schema:**
  - Đã thêm `teacherId` vào bảng `users` (`worker/schema.sql`, `js/data.js`, `worker/src/index.js`).
  - Đã cập nhật `userModal` cho phép chọn vai trò **Giáo viên** và gắn với 1 giáo viên trong bảng `teachers` (mỗi giáo viên tối đa một tài khoản).
- **Phạm vi dữ liệu (`scoped()` & Worker API):**
  - Giáo viên chỉ thấy lịch dạy/ca dạy của chính mình.
  - Chỉ thấy học viên mình phụ trách; giao diện chi tiết học viên ẩn tổng hợp học phí/công nợ.
  - Chỉ tạo báo cáo học tập & link video cho học viên của mình.
  - Xem phiếu lương cá nhân dạng chỉ đọc; không sửa chấm công, không xem lương giáo viên khác.
  - Bị chặn route Học phí tổng, Người dùng, Cài đặt; nút đăng ký học viên bị ẩn.
- **Bảo mật phía Server (`worker/src/index.js`):**
  - `GET /api/bootstrap` chỉ trả dữ liệu thuộc `teacherId` của user đang đăng nhập.
  - `POST /api/sync` chỉ cho phép giáo viên cập nhật `reports`, từ chối ghi đè các bảng khác.
- **Tài khoản mẫu:** `giaovien` / `Admin@3647` (Cô Lan Anh) trong dữ liệu seed mới.
- **Lưu ý nâng cấp D1:** Database đã tồn tại cần chạy `ALTER TABLE users ADD COLUMN teacherId TEXT;`.

### 2. ✅ Quản lý Giáo viên (CRUD đầy đủ) — Đã hoàn thành

- [x] Tab **Giáo viên** trong Lịch giáo viên đã có Thêm / Sửa / Xóa giáo viên (Họ tên, SĐT, Cơ sở chính, Đơn giá/ca, Màu hiển thị trên lịch).
- [x] Tạo nhanh tài khoản đăng nhập ngay từ thẻ giáo viên (chỉ admin; giáo viên đã có tài khoản sẽ hiện username thay cho nút tạo).
- [x] Kiểm tra ràng buộc trước khi xóa: chặn nếu giáo viên đã gắn tài khoản, đang có học viên, ca dạy, báo cáo hoặc chấm công.

### 3. ✅ Lịch sử đóng tiền & Xử lý sai sót nhập liệu — Đã hoàn thành

- [x] Hiển thị **Lịch sử giao dịch (`payments`)** ngay trong hồ sơ học viên (`studentDetailModal`): số tiền, ngày thu, hình thức, mã phiếu, ghi chú.
- [x] **Sửa / hủy giao dịch thu nhầm** (chọn lại phiếu nếu cần) và tự động tính lại `paid` trên phiếu thu, học viên và khóa học; chặn thu vượt số còn nợ.
- [x] **Xóa học viên** kèm xác nhận, xóa kèm khoá/phiếu/giao dịch/báo cáo liên quan.
- [ ] Bổ sung trường người ghi nhận (`createdBy`) khi làm Audit Log (Mục 13) để đối chiếu lâu dài.

### 4. ✅ Mã QR thật & Sao chép ảnh phiếu gửi Zalo — Đã hoàn thành (bản sao chép)

- [x] Thay `qrSvg()` mô phỏng bằng QR quét được thật (thư viện self-host `assets/vendor/qrcode.min.js`):
  - **Phiếu ghi danh:** QR VietQR theo ngân hàng, số tài khoản, số tiền còn nợ và mã phiếu; payload có CRC16 và đã đồng bộ logic ở `worker/src/index.js` (`GET /api/qr`).
  - **Phiếu báo cáo:** QR mở thẳng link video đàn của học viên.
- [x] Nút **Sao chép ảnh** xuất PNG của phiếu ghi danh bằng `html2canvas` để dán trực tiếp vào Zalo (fallback: sao chép nội dung chữ + tải PNG khi trình duyệt chặn Clipboard Image).
- [x] Xuất file PDF thật để tải xuống bằng `jsPDF` (phiếu ghi danh và phiếu báo cáo); nút In vẫn giữ cửa sổ in.
- [ ] Chưa gửi tự động qua Zalo OA — nằm ở Mục 12.

### 5. ✅ Sao lưu & Khôi phục dữ liệu (Backup / Restore) — Đã hoàn thành (JSON/CSV)

- [x] Trong Cài đặt → **Sao lưu & dữ liệu**: nút **Xuất sao lưu JSON** toàn bộ cơ sở dữ liệu, có ghi thời điểm sao lưu gần nhất trên thiết bị.
- [x] **Khôi phục từ file JSON** có xác nhận & kiểm tra cấu trúc (bắt buộc đủ bảng `users/branches/teachers/students/receipts/payments`); tài khoản đang đăng nhập được giữ lại nếu file không chứa tài khoản đó.
- [x] **Nhập học viên từ CSV** (kèm nút tải CSV mẫu): xem trước từng dòng hợp lệ/lỗi, chỉ nhập dòng hợp lệ và tạo kèm khoá/phiếu/giao dịch ban đầu.

---

## Giai đoạn 2 — Lớp học, Điểm danh & Lương chuẩn tháng

### 6. ✅ Gắn học viên vào Ca dạy & Điểm danh từng buổi — Đã hoàn thành

- [x] Gắn danh sách `studentIds` vào từng ca trong `schedules`: form ca dạy có danh sách học viên theo cơ sở để chọn/bỏ chọn; ô lịch hiện số học viên đã gắn; dữ liệu cũ được migration tự động (theo giáo viên + cơ sở của ca). Worker/D1: cột `schedules.studentIds` (Worker tự `ALTER` bổ sung khi bootstrap/sync nếu thiếu).
- [x] Màn hình **Điểm danh buổi học** theo ngày (nút Điểm danh ở Lịch giáo viên, drawer toàn chiều cao bên phải): đánh dấu *Có mặt / Nghỉ có phép / Nghỉ không phép / Dạy bù* kèm ghi chú, lưu vào bảng `sessionLogs` (gắn `createdBy`, `createdAt/updatedAt`).
- [x] Phân quyền: giáo viên chỉ điểm danh ca/học viên của mình; quản lý cơ sở chỉ trong cơ sở được giao (cả `scoped()` ở giao diện lẫn Worker `/api/bootstrap` + `/api/sync`).
- [ ] Thống kê số buổi đã học trong khóa và tự động đề xuất cộng ngày bảo lưu theo buổi nghỉ hợp lệ — tách khỏi điểm danh để tránh cộng trùng, làm cùng Mục 9/12 khi có số liệu buổi học ổn định.

### 7. ✅ Tính lương tháng theo số buổi thực dạy — Đã hoàn thành

- [x] Công thức ở `js/pages/salary.js`: đếm số buổi theo lịch trong tháng `YYYY-MM` (mỗi ca tuần × số ngày đúng thứ trong tháng) + ca dạy thêm − ca nghỉ thủ công, thay vì tính theo số ca 1 tuần.
- [x] Buổi đã điểm danh tính theo thực tế: ca có ít nhất 1 học viên *Có mặt/Dạy bù* = 1 buổi thực dạy; ca nghỉ hết không tính. Buổi chưa điểm danh vẫn tạm tính theo lịch để không mất lương giữa tháng. Cột lương hiện “lịch X · điểm danh a/b buổi”; form chấm công hiện số buổi thực dạy của tháng.
- [ ] Giáo viên xác nhận/phản hồi bảng chấm công trước khi chốt “Đã trả” — làm cùng cổng phụ huynh/Audit (Mục 9, 13).

### 8. ✅ Upload trực tiếp lên Cloudflare R2 từ giao diện — Đã hoàn thành

- [x] Worker có `POST /api/upload` (auth, giới hạn 10MB, lọc MIME ảnh/video/PDF, lưu R2, trả `url` khi có `R2_PUBLIC_BASE`).
- [x] Hàm `uploadToR2()` (XHR có tiến trình, kiểm tra `<=10MB` + MIME ngay ở trình duyệt): gắn vào **Cài đặt → Thông tin trung tâm** (tải logo/favicon lên R2, điền link vào ô tương ứng, nhấn Lưu để áp dụng) và **form Báo cáo học tập** (tải video/ảnh đàn, điền link vào ô video). Ở chế độ local chưa cấu hình Worker, nút báo lỗi thân thiện thay vì hỏng form.
- [ ] Triển khai thật cần đặt biến `R2_PUBLIC_BASE`; nếu chưa đặt, upload vẫn lưu được vào R2 nhưng chưa có link công khai để điền vào phiếu.

---

## Giai đoạn 3 — Mở rộng & Chuẩn hóa triển khai

### 9. ✅ Cổng tra cứu nhanh cho Phụ huynh — Đã hoàn thành

- [x] Liên kết riêng theo học viên (`#/parent/:token`, có QR trong hồ sơ học viên) giúp phụ huynh xem lịch học cố định, học phí đã đóng/còn lại, toàn bộ báo cáo kèm video của con — chỉ đọc.
- [x] Không cấp quyền quản trị: trang phụ huynh không cần đăng nhập; token hết hạn được (7/30/90/365 ngày) và thu hồi được ngay trong hồ sơ học viên (tạo link mới tự thu hồi link cũ). Chế độ API chỉ qua Worker `GET /api/parent/:token` (không trả dữ liệu quản trị), bảng `parentLinks` trong D1/local.
- [x] Xác nhận đã xem báo cáo: nút “Xác nhận đã xem” ở cổng phụ huynh ghi `reports.parentViewedAt` (endpoint `POST /api/parent/:token/view`), hiển thị chip ở cả cổng phụ huynh lẫn hồ sơ học viên; cổng ghi nhận lượt xem/lần xem cuối.

### 10. 🟡 Hoàn thiện Song ngữ Việt–Anh & Dọn repo — Đã có một phần

- [ ] Bổ sung đầy đủ khóa dịch `t(...)` trong `js/i18n.js` cho toàn bộ tiêu đề bảng, chip trạng thái, modal và thông báo.
- [ ] Di chuyển 13 ảnh mockup `.jpg` ở thư mục gốc vào `docs/mockups/` để gói deploy Cloudflare Pages/Workers gọn sạch.
- [x] Đã có chuyển đổi VI/EN ở thanh trên và áp dụng `dateFormat`/`currency` từ Cài đặt.

---

## Giai đoạn 4 — Tính năng bổ sung (đưa vào kế hoạch ngày 17/12/2026)

### 11. ⬜ CRM tuyển sinh & Học thử — Chưa triển khai

- Quản lý đầu mối học viên tiềm năng: nguồn giới thiệu, môn/nhạc cụ quan tâm, cơ sở, giáo viên phụ trách, lịch học thử.
- Trạng thái chăm sóc: mới liên hệ → đã hẹn học thử → đã học thử → đã ghi danh / từ chối.
- Nhắc hẹn học thử cho quản lý và giáo viên.
- Báo cáo tỷ lệ chuyển đổi học thử → ghi danh theo cơ sở/giáo viên.

### 12. ✅ Nhắc tự động đa kênh & Lịch sử gửi thông báo — Đã hoàn thành (webhook/sao chép Zalo)

- [x] Sinh nhắc: học phí đến hạn/quá hạn theo `alertDays` (nội dung kèm số còn nợ, thông tin ngân hàng và link cổng phụ huynh nếu có), báo cáo quá hạn/đến hạn trong 7 ngày theo `reportDays`.
- [x] Kênh gửi: **webhook Zalo OA** nếu cấu hình `zaloWebhookUrl` trong Cài đặt → Nhắc tự động; chưa cấu hình thì sao chép nội dung để dán Zalo. Mọi lượt gửi ghi vào bảng `notifications` (sent/failed/copied) để xem lại; chống gửi trùng cùng nhắc trong ngày (nút chuyển thành “Đã gửi hôm nay”).
- [x] Trung tâm nhắc mở từ chuông thông báo hoặc Cài đặt → Nhắc tự động: danh sách cần gửi + lịch sử gửi/thất bại kèm người gửi. Bật/tắt từng loại nhắc (phí/báo cáo) trong Cài đặt.
- [ ] PWA push cho người dùng nội bộ: bổ sung khi triển khai HTTPS thật có VAPID (hiện webhook/sao chép Zalo đã đủ vận hành).

### 13. ⬜ Nhật ký thao tác (Audit Log) & Hoàn tác thao tác nhạy cảm — Chưa triển khai

- Ghi lại ai đã tạo/sửa/xóa học viên, giao dịch, học phí, lương, người dùng và thời điểm thao tác.
- Ưu tiên ghi log cho: sửa/hủy giao dịch thu, đổi đơn giá/lương, đổi mật khẩu, xóa dữ liệu.
- Cho phép xem nhật ký theo người dùng/thời gian trong Cài đặt hoặc màn hình Người dùng.
- Cân nhắc cho phép hoàn tác các thao tác sửa dữ liệu gần đây khi có đủ dữ liệu trước/sau.

### 14. ⬜ Đối soát ngân hàng & Báo cáo quản trị sâu — Chưa triển khai

- Import sao kê ngân hàng, tự gợi ý khớp giao dịch chuyển khoản với `payments`.
- Báo cáo tỷ lệ gia hạn, học viên có nguy cơ nghỉ, công nợ theo phụ huynh.
- Doanh thu/lương theo giáo viên, cơ sở, môn học; cảnh báo giáo viên quá tải hoặc trùng ca.
- Xuất báo cáo quản trị theo khoảng thời gian tùy chọn (Excel/PDF đã có ở danh sách, mở rộng sang báo cáo tổng hợp).

### 15. ⬜ Ưu đãi theo phụ huynh & Gói đa môn — Chưa triển khai

- Gộp học viên theo cùng phụ huynh/SĐT, áp dụng giảm giá anh chị em hoặc ưu đãi trọn gói.
- Hỗ trợ đăng ký nhiều môn (piano/organ/guitar/vẽ/múa/võ thuật) trong cùng một hồ sơ nếu trung tâm mở rộng.
- Tính lại công nợ theo tổng phải thu của phụ huynh thay vì chỉ từng học viên/khoá riêng lẻ.

---

## Thứ tự triển khai đề xuất tiếp theo

1. ~~**Mục 2–5:** CRUD giáo viên, lịch sử giao dịch/sửa-hủy thu, QR thật/sao chép ảnh/PDF, backup/restore/import.~~ ✅ Đã hoàn thành 17/12/2026.
2. ~~**Mục 6–8:** Gắn học viên vào ca, điểm danh buổi học, lương theo buổi thực dạy, upload R2 từ giao diện.~~ ✅ Đã hoàn thành 18/12/2026.
3. ~~**Mục 9, 12:** Cổng phụ huynh và nhắc tự động.~~ ✅ Đã hoàn thành 18/12/2026 (link phụ huynh hết hạn/thu hồi được + xác nhận đã xem; nhắc qua webhook Zalo/sao chép nội dung, có lịch sử và chống trùng).
4. **Mục 11, 13–15:** CRM, audit log, đối soát/báo cáo sâu và ưu đãi theo phụ huynh.
5. **Mục 10:** Hoàn thiện song ngữ và dọn repo song song khi có thời gian.

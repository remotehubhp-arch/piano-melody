# Piano Melody — Quản lý lớp học piano

Webapp quản lý lớp dạy piano/organ/guitar, trung tâm âm nhạc, lớp vẽ/múa/võ thu theo khoá tháng.
Xem chi tiết chức năng trong `chuc_nang.txt`, thiết kế trong `ui-design.md`.

## Chạy local

```bash
npm run dev          # http://localhost:4173
```

Hoặc đăng ký cổng qua pm2 / pm2-manager:

```bash
npm run pm2:start    # pm2 start ecosystem.config.js  → cổng 4173
pm2 logs piano-melody
npm run pm2:stop
```

Đăng nhập mặc định:

- Quản trị viên: **admin** / **Admin@3647**
- Quản lý cơ sở: **quanly** / **Admin@3647** (chỉ cơ sở Hoàng Điệu, Thái Phiên)
- Giáo viên: **giaovien** / **Admin@3647** (Cô Lan Anh — chỉ lớp/ca/báo cáo/lương của mình)

## Tính năng chính

- Tổng quan đa cơ sở, biểu đồ doanh thu 6 tháng, donut học viên.
- Ghi danh học viên 1–12 tháng, tự tính ngày kết thúc/tái đóng, bảng giá + giảm giá, gia hạn chặn trùng, tạm nghỉ.
- Thu học phí nhiều lần, công nợ, lịch sử giao dịch/sửa/hủy khoản thu, phiếu ghi danh có QR VietQR thật, xuất PDF, sao chép ảnh/nội dung gửi Zalo.
- Kết quả học tập 1–5 sao + video + QR mở video thật, đếm ngược theo chu kỳ cài đặt, gửi Zalo bằng ảnh/nội dung.
- Lịch giáo viên tuần, CRUD giáo viên + tạo tài khoản nhanh, gắn học viên vào ca, điểm danh từng buổi (Có mặt/Nghỉ có phép/Nghỉ không phép/Dạy bù).
- Lương theo tháng tính theo số buổi: buổi đã điểm danh theo thực tế, chưa điểm danh theo lịch; chấm công thủ công (ca nghỉ/thêm, thưởng, khấu trừ).
- Upload ảnh/video/PDF lên Cloudflare R2 ngay từ giao diện (logo/favicon ở Cài đặt, video/ảnh đàn trong form báo cáo; tối đa 10MB/file).
- Cổng phụ huynh chỉ-đọc theo link riêng từng học viên (`#/parent/:token`, có QR, hết hạn/thu hồi được): xem lịch học, học phí, báo cáo + video và xác nhận đã xem.
- Nhắc tự động học phí/báo cáo (theo `alertDays`/`reportDays`): gửi qua webhook Zalo OA hoặc sao chép nội dung dán Zalo, có lịch sử gửi và chống gửi trùng trong ngày.
- Sao lưu JSON, khôi phục có kiểm tra, nhập học viên từ CSV có xem trước lỗi.
- Phân quyền admin / quản lý cơ sở / giáo viên theo từng cơ sở và lớp phụ trách, song ngữ Việt–Anh, đổi tiền tệ/ngày.
- PWA cài được trên Android/iOS/desktop, dùng offline.
- Font Be Vietnam Pro self-host, chỉ 4 weight 400/500/600/700 (không dùng 800).
- Logo bản quyền: **Macxa Group Cloud — Concept 4 (Precision Monogram)** từ central-skills, đặt ở chân sidebar và form đăng nhập. Brand Piano Melody giữ nguyên.

## Cloudflare D1 + R2

```bash
# 1. Tạo D1 & R2, điền database_id / bucket_name vào worker/wrangler.toml
npx wrangler d1 create piano-melody-db
npx wrangler r2 bucket create piano-melody-assets

# 2. Tạo bảng
npm run db:init

# 3. Deploy Worker API
npm run deploy
```

Worker (`worker/src/index.js`) cung cấp:
`GET /api/health`, `POST /api/login`, `GET /api/bootstrap`, `POST /api/sync`,
`POST /api/upload` (R2), `GET /api/qr`.

Khi triển khai thật, đặt biến `R2_PUBLIC_BASE` (URL công khai của bucket R2)
để `/api/upload` trả link dùng được cho logo/video; D1 cũ sẽ được Worker tự
bổ sung cột `schedules.studentIds` và bảng `sessionLogs` ở lần bootstrap/sync
đầu tiên (hoặc chạy lại `npm run db:init` với `worker/schema.sql` mới).

> QR trên phiếu là VietQR thật (payload + CRC16, tạo ở giao diện và đồng bộ ở
> `GET /api/qr` của Worker). Nút Zalo hiện sao chép ảnh PNG/nội dung để dán vào
> cuộc trò chuyện; gửi tự động qua Zalo OA nằm ở ROADMAP Mục 12.

Ở chế độ local, dữ liệu lưu trong `localStorage`. Để dùng API từ xa, gán
`window.API_BASE = 'https://<worker>.<account>.workers.dev'` trước khi tải `js/app.js`.

## Cấu trúc

```
index.html              Shell SPA + màn hình đăng nhập
manifest.webmanifest    PWA manifest
sw.js                   Service worker (offline)
css/fonts.css           @font-face Be Vietnam Pro (400/500/600/700)
css/styles.css          Design system + responsive
assets/logo.svg         Logo dùng làm favicon
assets/icons/           Icon PWA (PNG 180/192/512 + maskable)
assets/copyright/       Logo bản quyền Macxa (mark + lockup)
js/data.js              Store D1-shaped + dữ liệu mẫu
js/pages/*.js           Router pages
js/modals.js            Modal dùng chung
worker/                 Cloudflare Worker + D1 schema + R2
scripts/make_icons.py   Tạo icon PWA từ logo
ecosystem.config.js     Cấu hình PM2 (cổng 4173)
ui-design.md            Thiết kế & lịch sử thay đổi
ROADMAP.md              Kế hoạch phát triển (vai trò giáo viên, điểm danh, QR...)
```

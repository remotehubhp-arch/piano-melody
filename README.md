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

## Cloudflare (đang chạy thật)

- **Website:** https://hocpiano.ungdung.cloud (Worker dự phòng: https://piano-melody.remotehubhp.workers.dev)
- **GitHub:** https://github.com/remotehubhp-arch/piano-melody
- **Kiến trúc:** một Cloudflare Worker (`piano-melody`) phục vụ cả giao diện tĩnh (Workers Static Assets, thư mục gốc) lẫn API (`/api/*`, `run_worker_first`), gắn D1 + R2. Cấu hình ở `wrangler.jsonc`.
- **D1:** `piano-melody-db` (binding `DB`) · **R2:** `piano-melody-assets` (binding `R2`) · **Custom domain:** `hocpiano.ungdung.cloud` trên zone `ungdung.cloud`.
- **Đăng nhập production:** `admin` / `Admin@3647` (đổi mật khẩu sau lần đăng nhập đầu).

Worker (`worker/src/index.js`) cung cấp:
`GET /api/health`, `POST /api/login`, `GET /api/bootstrap`, `POST /api/sync`,
`POST /api/upload` (R2), `GET /api/qr`, cổng phụ huynh `GET /api/parent/:token` + `POST /api/parent/:token/view`.

Lệnh triển khai chuẩn (dùng cho PushGit **Deploy All**):

```bash
npm install        # gồm wrangler (devDependency)
npm run verify     # kiểm tra cú pháp JS/Python PushGit, ràng buộc font, cấu hình CF
npm run cf:build   # kiểm tra cấu hình + ghi dấu build (.worker-release.json)
npm run cf:deploy  # verify → wrangler deploy → smoke test website + /api/health
npm run db:init    # tạo/cập nhật bảng D1 từ worker/schema.sql trên production
```

Trên Cloudflare, `js/config.js` tự đặt `window.API_BASE = location.origin`; ở localhost (PM2 cổng 4173) vẫn là chế độ localStorage như cũ. Khi đặt biến `R2_PUBLIC_BASE` (URL công khai của bucket R2), `/api/upload` sẽ trả link dùng được cho logo/video. D1 cũ được Worker tự bổ sung cột/bảng thiếu ở lần bootstrap/sync đầu tiên.

> QR trên phiếu là VietQR thật (payload + CRC16, tạo ở giao diện và đồng bộ ở
> `GET /api/qr` của Worker). Nút Zalo hiện sao chép ảnh PNG/nội dung để dán vào
> cuộc trò chuyện; nhắc tự động gửi qua webhook Zalo nếu cấu hình trong Cài đặt.

## PushGit (một nút Deploy All)

Chạy bằng `run_pushgit.bat` (hoặc `python PushGit.py` / `python PushGit_Cloudflare.py`):

- **STATUS / SYNC / BACKUP LOCAL (ZIP) / BACKUP GIT (tag):** kiểm tra Git, kéo bản mới, sao lưu zip (đã loại file bí mật), tạo tag backup đẩy GitHub.
- **DEV (PM2):** chạy server local cổng 4173 · **BUILD CF:** `npm run cf:build` · **DEPLOY CF:** `npm run cf:deploy`.
- **PUSH GIT:** commit + push GitHub (`remotehubhp-arch/piano-melody`, nhánh hiện tại).
- **🔥 DEPLOY ALL:** `verify` → commit/push GitHub → `cf:build` → `cf:deploy` → smoke test `hocpiano.ungdung.cloud`. Log thời gian thực trên giao diện; không chạy chồng tác vụ; lệnh con chạy ẩn cửa sổ CMD.
- **CONFIG:** điền GitHub owner/repo/email + **GitHub Token** của riêng dự án này (lưu ở `.github_token` + `pushgit_config.json`, hai file này nằm trong `.gitignore`, không lên GitHub/ZIP backup). Chưa dán token thì PushGit chưa push được — mở CONFIG, dán token rồi Lưu.

Cần Python + PySide6 (`pip install PySide6`) và đã đăng nhập Cloudflare bằng Wrangler (`wrangler login` hoặc biến `CLOUDFLARE_API_TOKEN`).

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
worker/                 Cloudflare Worker API + D1 schema (wrangler.jsonc ở thư mục gốc)
PushGit.py              Công cụ Deploy All một nút (GitHub + Cloudflare)
scripts/make_icons.py   Tạo icon PWA từ logo
scripts/verify.mjs      Kiểm tra trước deploy (npm run verify)
ecosystem.config.js     Cấu hình PM2 (cổng 4173)
ui-design.md            Thiết kế & lịch sử thay đổi
ROADMAP.md              Kế hoạch phát triển (vai trò giáo viên, điểm danh, QR...)
```

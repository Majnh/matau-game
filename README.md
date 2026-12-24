# MaTau Game

MaTau Game là nền tảng trò chơi bài và boardgame trên trình duyệt. Frontend dùng React và Vite. Backend dùng Cloudflare Workers, Durable Objects và D1.

## Chạy cục bộ

```sh
npm ci --prefix backend
npm ci --prefix frontend
npm --prefix backend run db:migrate:local
```

Sao chép `backend/.dev.vars.example` thành `backend/.dev.vars`. Điền thông tin quản trị và các khóa riêng nếu bạn dùng Solo. Mở hai terminal và chạy `npm run dev:backend` ở một terminal, `npm run dev:frontend` ở terminal còn lại. Truy cập `http://localhost:5173`.

Chạy `npm run check:fast` từ thư mục gốc để kiểm tra kiểu dữ liệu và chạy các bộ test liên quan. Báo cáo giả lập được sinh ở `docs/audits/`.

## Cấu hình triển khai

Đặt `VITE_API_URL`, `VITE_WS_URL` và `VITE_TURNSTILE_SITE_KEY` trong môi trường build frontend. Đặt thông tin nhạy cảm của backend trong Worker Secrets. Cấu hình D1 và origin trước khi deploy. [Hướng dẫn backend](backend/README.md) · [Cấu hình Solo](backend/src/solo-vault/README.md)

Workflow GitHub Actions kiểm tra pull request và triển khai nhánh `main` lên Cloudflare. Cấu hình secret `CLOUDFLARE_API_TOKEN` và các biến `CLOUDFLARE_ACCOUNT_ID`, `PAGES_PROJECT_NAME`, `VITE_API_URL`, `VITE_WS_URL`, `VITE_TURNSTILE_SITE_KEY` trong GitHub Actions. Worker và D1 được triển khai trước khi upload `frontend/dist` lên Pages.

Build production trong CI bật Balatro khi `VITE_SOLO_ENABLED=true` và dùng bộ ảnh bài trong `frontend/public/games/balatro/sprites/`. Balatro cần cấu hình quản trị trên Worker. Nếu chưa cấu hình Resend, quản trị viên xử lý yêu cầu cấp quyền trong `/solo/admin`. Các test đối chiếu kết quả tính điểm dùng tài liệu cục bộ tại `docs/references/` khi có dữ liệu tham chiếu.

Asset Balatro có quyền phân phối được đặt trong `frontend/public/games/balatro/`. Font m6x11plus do Daniel Linssen thiết kế. [Nguồn font](https://managore.itch.io/m6x11)

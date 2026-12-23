# LingoArena Customer

Trang người học của LingoArena. Next.js 16 (App Router), next-intl (vi/en), Tailwind.

> Next.js 16 có nhiều thay đổi so với các bản trước. Xem `AGENTS.md` và tài liệu trong `node_modules/next/dist/docs/` trước khi sửa code.

## Chạy ở máy

```bash
cp .env.example .env.local   # NEXT_PUBLIC_API_URL trỏ tới API, mặc định http://localhost:4300/api
npm ci
npm run dev                  # http://localhost:2504
```

API (`lingoarena-api`) cần chạy trước.

## Biến môi trường

Các biến `NEXT_PUBLIC_*` được đóng vào bản build, nên phải có lúc build.

| Biến | Bắt buộc | Ý nghĩa |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | khi build production | Địa chỉ API, ví dụ `https://api.lingoarena.vn/api`. Thiếu thì build dừng. |
| `NEXT_PUBLIC_SITE_URL` | nên có | Tên miền công khai, dùng cho sitemap, robots, Open Graph. Chứa `localhost`/`staging` thì robots chặn máy tìm kiếm. |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | tuỳ chọn | Email hỗ trợ hiện trên trang |
| `NEXT_PUBLIC_OPERATOR_NAME` | tuỳ chọn | Tên đơn vị vận hành trong trang pháp lý |

## Build và triển khai

```bash
NEXT_PUBLIC_API_URL=https://api.example.com/api npm run build
```

`next.config.ts` bật `output: "standalone"`; `Dockerfile` đóng gói bản standalone. Image được GitHub Actions build khi đã đặt Repository variable `NEXT_PUBLIC_API_URL`. Hướng dẫn triển khai đầy đủ nằm ở repo API: `deploy/README.md`.

## Trang pháp lý

`src/app/[locale]/(public)/privacy`, `terms`, `operating`, `about`. Ngày cập nhật đặt ở `LEGAL_UPDATED_AT` trong `src/lib/site.ts`.

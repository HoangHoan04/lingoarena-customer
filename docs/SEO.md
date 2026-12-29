# Trang công khai và công cụ tìm kiếm

| Trang | Khi nào cho lên Google |
| --- | --- |
| `/tu-vung/:slug` | Từ có trong bảng `seo_word_pages` của API (chọn bằng `yarn seed:seo`, tối đa 500 từ đủ kỹ) |
| `/tu-vung` | Có từ 20 từ được mở |
| `/ngu-phap/:slug` | Có cấu trúc đã duyệt, phần cách dùng và từ 2 ví dụ |
| `/vocabulary/:slug` | Bộ thẻ công khai của hệ thống, từ 8 từ |
| `/courses/:slug` | Đã xuất bản và có bài |
| `/luyen-thi/:exam` | Luôn mở. Nội dung ở `src/lib/exam-guide.ts`, ghi nguồn và ngày đối chiếu |

- Trang mới mặc định là riêng tư (`noindex` ở layout). Muốn mở thì gọi `pageMeta()` trong `src/lib/seo.ts`.
- Trang ngoài danh sách vẫn xem được, chỉ không đưa lên Google.
- `sitemap.xml` tự lấy đúng các trang trên từ API, dữ liệu giữ một giờ.
- Cần biến `NEXT_PUBLIC_SITE_URL` đúng tên miền thật lúc build.
- Sau khi nạp thêm từ vựng: chạy `yarn seed:seo` trong lingoarena-api.
- Còn trống nên giữ `noindex`: `/reading`, `/listening`, `/writing`, `/speaking`, `/leaderboard`, `/chinese/hanzi`.

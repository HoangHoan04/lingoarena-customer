# Tiến độ giao diện người học

Đối chiếu từng màn trong bản thiết kế với mã trong kho này. Cập nhật ngày 29/12/2026.

- 280 màn của bản thiết kế, tất cả đã có trong mã, thêm 6 mục nền tối và thành phần chung.
- 207 màn không có ghi chú: không thấy điểm nào khác bản thiết kế. Phần này được soát theo 73 đường dẫn và các luồng chính trên máy chủ thật ở máy thử, không phải từng trạng thái nhỏ của từng màn. Phần AI chấm và trả lời dùng bản giả lập, chưa gọi AI thật.
- 73 màn có ghi chú: khác bản vẽ ở một chi tiết, hoặc còn phần chưa thử được. Trong đó 38 màn mới chạy bằng dữ liệu giả vì máy thử chưa có nội dung tương ứng.
- 19 trò chơi đã vẽ lại theo bản thiết kế ngày 26/12. Vào trò nào cũng chơi được ngay với bộ "Từ khởi động" có sẵn (40 từ tiếng Anh, 24 từ tiếng Trung) và mức Vừa. Bộ thẻ ít từ được thêm từ khởi động cho đủ ván.
- Cuộc gọi với AI hiện nhân vật 3D dáng người thật, cùng người đã chọn ở trang quản trị. `src/components/persona/{stage,visemes,people}.ts` và `public/characters` chép nguyên từ lingoarena-admin, sửa thì sửa cả hai bên. Mô hình của Microsoft Rocketbox (giấy phép MIT, giữ `LICENSE-ROCKETBOX.md`). Chưa thử trên điện thoại thật và với giọng đọc thật.
- Sáu nhân vật 2D và chuyển động (29/12) nằm ở `src/components/cast`. Dùng `<Buddy who mood size />`; `bust` lấy gương mặt, `talk` nhép miệng theo giọng đang đọc. Nét vẽ (`art.js`) tải riêng sau khi trang hiện. Mỗi chuyển động dưới một giây rồi dừng hẳn, đứng yên khi máy hoặc cài đặt chọn giảm chuyển động; chỉ lúc đang tải và lúc nhép miệng mới chạy liên tục.
  - Trong bài: Nghé dẫn bài tiếng Anh, Tiểu Mỹ tiếng Trung, Khoa bài kiểm tra, Bà Sáu hội thoại và câu chuyện, Cô Mai mẹo và lời giải thích. Bin mới có ở mốc 30 và 100 ngày, chờ khu trẻ em.
  - Mốc 7, 30, 100 ngày có màn riêng và thẻ ảnh để chia sẻ, thẻ không kèm tên người học. Xem lại ở trang Chuỗi ngày.
  - Đã thử với dữ liệu giả, máy chậm 4 và 6 lần. Chưa thử trên điện thoại thật, chưa thử với giọng đọc thật, chưa xem trang kết quả thi và cuối truyện có nhân vật.
- Nền tối dùng chung cho mọi màn, đổi bằng nút mặt trăng hoặc trong Cài đặt học.

Giao diện hiện chỉ có tiếng Việt. Chưa bật nút đổi sang tiếng Anh vì chưa có bản dịch.


## Trang công khai (9)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| Trang chủ giới thiệu | `/` |  |
| Bảng giá | `/pricing` | Giá Plus và Pro để “Sắp có giá” cho tới khi điền trong trang quản trị |
| Giới thiệu | `/about` |  |
| Điều khoản dịch vụ | `/terms` |  |
| Chính sách quyền riêng tư | `/privacy` |  |
| Quy chế hoạt động | `/operating` |  |
| Nguồn dữ liệu và giấy phép | `/sources` |  |
| Không tìm thấy trang | địa chỉ không tồn tại |  |
| Lỗi hệ thống | trang lỗi |  |

## Tài khoản (9)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| Đăng nhập | `/login` |  |
| Đăng nhập: sai thông tin | `/login` |  |
| Đăng ký | `/register` |  |
| Đăng ký: xác thực email | `/register` | Chưa thử nhận email thật |
| Đang nối tài khoản Google | `/oauth-callback` | Chưa thử với Google thật |
| Quên mật khẩu: nhập email | `/forgot-password` |  |
| Quên mật khẩu: nhập mã, mã sai | `/forgot-password` | Chưa thử nhận email thật |
| Quên mật khẩu: mật khẩu mới | `/forgot-password` | Chưa thử nhận email thật |
| Quên mật khẩu: xong | `/forgot-password` |  |

## Bắt đầu (8)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| 1. Chọn ngôn ngữ | `/start/language` |  |
| 2. Chọn mục tiêu | `/start/goal` |  |
| 3. Mục tiêu mỗi ngày | `/start/daily-goal` |  |
| 4. Giờ nhắc học | `/start/reminder` |  |
| 5. Điểm bắt đầu | `/start/level` |  |
| Giới thiệu bài xếp lớp | `/placement-test` |  |
| Câu hỏi xếp lớp | `/placement-test/run` |  |
| Kết quả xếp lớp | `/placement-test/result` |  |

## Đường học (14)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| Đường học: Tiếng Anh | `/learn` |  |
| Đường học: Tiếng Trung | `/learn` |  |
| Tất cả các phần: Tiếng Anh | `/learn/sections` |  |
| Tất cả các phần: Tiếng Trung | `/learn/sections` |  |
| Mẹo ngữ pháp: Tiếng Anh (F06) | `/learn/units/:id/tips` |  |
| Mẹo ngữ pháp: Tiếng Trung | `/learn/units/:id/tips` |  |
| Đổi khóa học | thanh trên, nút khóa |  |
| Xác nhận thi vượt | `/learn/units/:id/jump` |  |
| Kiểm tra cuối đơn vị | `/learn/units/:id/test` |  |
| Bảng pinyin và 4 thanh | `/learn/pinyin` |  |
| Đường học: Tiếng Anh, điện thoại | `/learn` |  |
| Đường học: Tiếng Trung, điện thoại | `/learn` |  |
| Mẹo mở trong bài học | trong bài học |  |
| Đã xong mục tiêu hôm nay | `/learn` |  |

## Bài học, 20 dạng câu (40)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| E01. Chọn tranh đúng nghĩa | `/learn/lesson/:id` | Thử bằng dữ liệu giả |
| E01. Chọn tranh, tiếng Trung | `/learn/lesson/:id` | Thử bằng dữ liệu giả |
| E02. Chọn bản dịch đúng | `/learn/lesson/:id` |  |
| E03. Sắp xếp ô chữ: Việt sang Anh | `/learn/lesson/:id` |  |
| E04. Sắp xếp ô chữ: Trung sang Việt | `/learn/lesson/:id` |  |
| E05. Gõ bản dịch tự do | `/learn/lesson/:id` |  |
| E06. Nghe và chọn | `/learn/lesson/:id` |  |
| E07. Nghe và gõ lại | `/learn/lesson/:id` |  |
| E08. Điền vào chỗ trống | `/learn/lesson/:id` |  |
| E09. Ghép cặp, có giờ | `/learn/lesson/:id` |  |
| E10. Nói lại câu | `/learn/lesson/:id` | Chưa thử bằng giọng thật |
| E10. Kết quả phát âm | `/learn/lesson/:id` | Chưa thử bằng giọng thật |
| E11. Trả lời bằng lời nói | `/learn/lesson/:id` | Chưa thử bằng giọng thật. Thử bằng dữ liệu giả |
| E12. Chọn câu đáp | `/learn/lesson/:id` |  |
| E13. Câu chuyện có câu hỏi | `/learn/lesson/:id` |  |
| E14. Chọn thanh điệu | `/learn/lesson/:id` |  |
| E15. Nghe và chọn pinyin | `/learn/lesson/:id` |  |
| E16. Viết chữ theo nét | `/learn/lesson/:id` |  |
| E17. Ghép bộ thủ thành chữ | `/learn/lesson/:id` |  |
| E18. Phân biệt chữ dễ nhầm | `/learn/lesson/:id` |  |
| E19. Chọn âm và trọng âm | `/learn/lesson/:id` |  |
| E20. Viết đoạn ngắn | `/learn/lesson/:id` | Thử bằng dữ liệu giả |
| Phản hồi: đúng | `/learn/lesson/:id` |  |
| Phản hồi: sai | `/learn/lesson/:id` |  |
| Vì sao sai? AI giải thích (F12) | `/learn/lesson/:id` |  |
| Báo lỗi câu | `/learn/lesson/:id` |  |
| Sửa lỗi cuối bài | `/learn/lesson/:id` |  |
| Hoàn thành bài | `/learn/lesson/:id` |  |
| Xem lại các câu trong bài | `/learn/lesson/:id` |  |
| Chuỗi ngày tăng | `/learn/lesson/:id` |  |
| Xong nhiệm vụ | `/learn/lesson/:id` |  |
| Xác nhận thoát bài | `/learn/lesson/:id` |  |
| Mất mạng giữa bài | `/learn/lesson/:id` | Thử bằng dữ liệu giả |
| Tạm ẩn câu nghe, câu nói | `/learn/lesson/:id` |  |
| Đồng ý ghi âm giọng nói | `/learn/lesson/:id` |  |
| Quảng cáo nhẹ sau bài | `/learn/lesson/:id` | Thử bằng dữ liệu giả |
| Trình chạy bài trên máy tính: E03 | `/learn/lesson/:id` |  |
| Trình chạy bài trên máy tính: E07 | `/learn/lesson/:id` |  |
| Trình chạy bài trên máy tính: E16 | `/learn/lesson/:id` |  |
| Phản hồi sai trên máy tính | `/learn/lesson/:id` |  |

## Ôn tập (13)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| Ôn tập | `/review` |  |
| Kho kiến thức | `/review/items` |  |
| Sổ tay từ vựng | `/vocabulary/notebook` |  |
| Lịch ôn hoạt động ra sao | `/vocabulary/srs` |  |
| Thêm từ vào sổ tay | `/vocabulary/notebook` |  |
| Ôn tập, điện thoại | `/review` |  |
| Mặt trước thẻ | `/review/session` |  |
| Mặt sau thẻ, tự đánh giá | `/review/session` |  |
| Thẻ dạng gõ lại | `/review/session` |  |
| Thẻ chữ Hán | `/review/session` | Thử bằng dữ liệu giả |
| Ôn nhanh 5 thẻ | `/review/quick` |  |
| Xong phiên ôn | `/review/session` |  |
| Không có thẻ đến hạn | `/review` |  |

## Luyện tập (74)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| Luyện tập | `/practice` |  |
| Luyện tập, điện thoại | `/practice` |  |
| Bộ thẻ từ vựng | `/vocabulary` |  |
| Chi tiết bộ thẻ | `/vocabulary/:slug` |  |
| Từ điển | `/vocabulary/dictionary` |  |
| Chi tiết từ | `/tu-vung/:slug`, chữ Hán `/vocabulary/words/:id` |  |
| Tra và tập viết chữ Hán | `/chinese/hanzi` |  |
| Lật thẻ | `/vocabulary/:slug/study` |  |
| Trắc nghiệm nghĩa | `/vocabulary/:slug/study` |  |
| Điền từ | `/vocabulary/:slug/study` |  |
| Nghĩa sang từ | `/vocabulary/:slug/study` |  |
| Nói theo | `/vocabulary/:slug/study` |  |
| Kết quả học bộ thẻ | `/vocabulary/:slug/study` |  |
| Danh sách trò chơi | `/vocabulary/games` |  |
| Chọn bộ thẻ để chơi | `/vocabulary/games` |  |
| Trước khi chơi | `/vocabulary/games/:id` |  |
| Hết ván | `/vocabulary/games/:id` |  |
| Đoán chữ | `/vocabulary/games/hangman` |  |
| Xáo chữ cái | `/vocabulary/games/word-scramble` |  |
| Điền chữ còn thiếu | `/vocabulary/games/missing-letter` |  |
| Tìm từ ẩn | `/vocabulary/games/word-search` |  |
| Ô chữ từ khóa dọc | `/vocabulary/games/crossword-vertical` |  |
| Ô chữ đan xen | `/vocabulary/games/crossword-classic` |  |
| Nấc thang từ | `/vocabulary/games/word-ladder` |  |
| Lật thẻ tìm cặp | `/vocabulary/games/memory-match` |  |
| Nối nghĩa | `/vocabulary/games/matching-pairs` |  |
| Quẹt thẻ | `/vocabulary/games/flashcard-swipe` |  |
| Bốn đáp án | `/vocabulary/games/multiple-choice` |  |
| Điền vào câu | `/vocabulary/games/fill-blank` |  |
| Đúng hay sai | `/vocabulary/games/true-false` |  |
| Nghe gõ lại | `/vocabulary/games/listen-type` |  |
| Nghe chọn từ | `/vocabulary/games/listen-choose` |  |
| Thử thách phát âm | `/vocabulary/games/pronunciation` | Chấm bằng nhận giọng nói của trình duyệt (Chrome, Edge, Safari). Mới thử bằng giọng giả lập, chưa thử giọng người thật |
| Đua 60 giây | `/vocabulary/games/speed-round` |  |
| Xếp thành câu | `/vocabulary/games/sentence-builder` |  |
| Nối chữ | `/vocabulary/games/word-chain` |  |
| Ngữ pháp | `/ngu-phap` |  |
| Bài ngữ pháp | `/ngu-phap/:slug` |  |
| Bài tập ngữ pháp | `/grammar/:slug/quiz` |  |
| Kết quả bài tập ngữ pháp | `/grammar/:slug/quiz` |  |
| Bảng tóm tắt ngữ pháp | `/grammar/sheet` |  |
| Thư viện nghe | `/listening` |  |
| Chép chính tả từ video | `/listening/:id` | Chưa phát được video YouTube trong môi trường thử. Chỉ mở được video đã có phụ đề trong kho |
| Cài đặt nghe | `/listening/:id` |  |
| Bài nghe trả lời câu hỏi | `/listening/:id` |  |
| Kết quả bài nghe | `/listening/:id` |  |
| Thư viện đọc | `/reading` |  |
| Phòng đọc | `/reading/:id` |  |
| Tra từ khi đọc | `/reading/:id` |  |
| Kết quả bài đọc | `/reading/:id` |  |
| Đọc tốc độ | `/reading/speed` |  |
| Truyện phân cấp | `/reading/graded` | Chưa có truyện nào trong dữ liệu thử, danh sách trống. Thử bằng dữ liệu giả |
| Đọc truyện | `/reading/graded/:id` | Thử bằng dữ liệu giả |
| Hỏi sau truyện | `/reading/graded/:id` | Thử bằng dữ liệu giả |
| Thư viện đề viết | `/writing` |  |
| Tự nhập đề | `/writing/new` |  |
| Phòng viết | `/writing/:id` |  |
| Đang chấm bài | `/writing/submissions/:id` |  |
| Kết quả chấm bài viết | `/writing/submissions/:id` |  |
| Viết lại câu | `/writing/rewrite` | Chỉ hiện câu có từ khóa hoặc đáp án mẫu. Chưa có đề loại này trong dữ liệu thử |
| Phát âm | `/practice/pronunciation` |  |
| Bảng phiên âm IPA | `/practice/pronunciation/ipa` |  |
| Đang thu âm | `/practice/pronunciation/run` | Chưa thử bằng giọng thật |
| Kết quả phát âm | `/practice/pronunciation/run` | Nhận dạng giọng nói của trình duyệt, chưa thử bằng giọng thật |
| Chọn nhân vật AI | `/ai-conversation` | Không có nhiệm vụ trong cuộc nói chuyện vì máy chủ chưa có |
| Nhắn tin với AI | `/ai-conversation/:id` |  |
| Gọi với AI | `/ai-conversation/:id/call` | Chưa thử với giọng nói thật |
| Tổng kết cuộc nói chuyện | `/ai-conversation/:id/summary` | Không có phần chấm phát âm vì máy chủ chưa trả về |
| Sảnh phòng nói | `/speaking` |  |
| Tạo phòng nói | `/speaking` |  |
| Vào phòng: tên hiển thị | `/speaking/:id` |  |
| Chờ chủ phòng duyệt | `/speaking/:id` |  |
| Trong phòng nói | `/speaking/:id` | Mạng chặt cần thêm máy chủ TURN (NEXT_PUBLIC_ICE_SERVERS). Chưa giới hạn người dưới 18 tuổi vì máy chủ chưa có quy tắc |
| Xác nhận rời phòng | `/speaking/:id` |  |

## Luyện thi (50)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| Luyện thi | `/exams` |  |
| Trang kỳ thi TOEIC | `/practice/toeic` |  |
| Trang kỳ thi IELTS Academic | `/practice/ielts` |  |
| Trang kỳ thi VSTEP bậc 3 đến 5 | `/practice/vstep` |  |
| Trang kỳ thi Aptis ESOL General | `/practice/aptis` |  |
| Trang kỳ thi HSK 1 và 2 | `/practice/hsk` |  |
| Lịch sử làm bài | `/practice/history` |  |
| Trước khi vào thi | `/practice/:exam/exam` |  |
| Bảng câu hỏi | `/practice/attempts/:id/run` |  |
| Phòng thi trên điện thoại | `/practice/attempts/:id/run` |  |
| Thoát khi đang thi | `/practice/attempts/:id/run` |  |
| Chuyển phần thi | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| Xác nhận nộp bài | `/practice/attempts/:id/run` |  |
| Hết giờ | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| Mất mạng khi thi | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| Không mở được đề | `/practice/:exam/exam` |  |
| TOEIC Listening Part 1 | `/practice/attempts/:id/run` |  |
| TOEIC Listening Part 3, 4 | `/practice/attempts/:id/run` |  |
| TOEIC Reading Part 5, 6 | `/practice/attempts/:id/run` |  |
| TOEIC Reading Part 7 | `/practice/attempts/:id/run` |  |
| TOEIC Speaking | `/practice/attempts/:id/run` |  |
| TOEIC Writing | `/practice/attempts/:id/run` |  |
| IELTS Listening | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| IELTS Reading | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| IELTS Writing Task 1 | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| IELTS Speaking Part 2 | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| VSTEP Nghe | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| VSTEP Đọc | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| VSTEP Viết | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| VSTEP Nói: phát triển chủ đề | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| Aptis Ngữ pháp | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| Aptis Từ vựng | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| Aptis Nghe | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| Aptis Đọc: sắp xếp câu | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| Aptis Viết: trò chuyện | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| Aptis Nói: so sánh tranh | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| HSK Nghe | `/practice/attempts/:id/run` |  |
| HSK Đọc: ghép câu và tranh | `/practice/attempts/:id/run` |  |
| HSK Viết (từ cấp 3) | `/practice/attempts/:id/run` | Thử bằng dữ liệu giả |
| Đã nộp, chờ chấm | `/practice/attempts/:id/run` |  |
| Kết quả TOEIC | `/practice/attempts/:id` |  |
| Kết quả IELTS | `/practice/attempts/:id` | Thử bằng dữ liệu giả |
| Kết quả VSTEP | `/practice/attempts/:id` | Thử bằng dữ liệu giả |
| Kết quả Aptis | `/practice/attempts/:id` | Thử bằng dữ liệu giả |
| Kết quả HSK | `/practice/attempts/:id` | Thử bằng dữ liệu giả |
| Kết quả phần nói | `/practice/attempts/:id` | Điểm nói chờ AI hoặc giáo viên chấm |
| Xem lại đáp án | `/practice/attempts/:id/review` |  |
| Tạo lộ trình | `/path` | Lộ trình mỗi tuần tối đa 4 việc do máy chủ |
| Lộ trình của tôi | `/path` |  |
| Sổ lỗi sai | `/path/errors` |  |

## Giải đấu (21)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| Giải đấu tuần | `/league` |  |
| Giải đấu, điện thoại | `/league` |  |
| Chưa vào giải tuần này | `/league` | Thử bằng dữ liệu giả |
| Kết quả cuối tuần | `/league/result` | Thử bằng dữ liệu giả |
| Nhiệm vụ | `/quests` |  |
| Mời làm nhiệm vụ đôi | `/quests` | Thử bằng dữ liệu giả |
| Huy hiệu | `/achievements` |  |
| Nhận huy hiệu mới | `/achievements, cuối bài học` |  |
| Chuỗi ngày học | `/streak` |  |
| Chuỗi bị ngắt | `/streak/lost` | Thử bằng dữ liệu giả |
| Cửa hàng đá quý | `/shop` |  |
| Bạn bè | `/friends` |  |
| Thêm bạn | `/friends` |  |
| Trang của bạn bè | `/u/:username` | Thử bằng dữ liệu giả |
| Sảnh đấu trường | `/arena` | Không có mùa giải vì máy chủ chưa có dữ liệu |
| Phòng riêng | `/arena` |  |
| Đang tìm đối thủ | `/arena/find` |  |
| Đã có đối thủ | `/arena/find` |  |
| Đang đấu | `/arena/match/:id` |  |
| Kết quả trận đấu | `/arena/match/:id` |  |
| Bảng xếp hạng | `/leaderboard` |  |

## Khóa học, lớp học (16)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| Danh sách khóa học | `/courses` |  |
| Chi tiết khóa học | `/courses/:slug` | Không mua lẻ từng khóa trong ứng dụng vì máy chủ chưa có. Quản trị mở khóa trả phí bằng tay sau khi nhận tiền, gói Plus và Pro không mở các khóa này |
| Xem bài học video | `/courses/:slug/learn/:lessonId` | Chưa phát được video YouTube trong môi trường thử |
| Bài tập sau video | `/courses/:slug/learn/:lessonId` |  |
| Hoàn thành khóa học | `/courses/:slug/done` |  |
| Lớp học của tôi | `/classes` |  |
| Lớp học: bài tập | `/classes/:id` |  |
| Lớp học: thông báo | `/classes/:id` |  |
| Lớp học: giáo trình | `/classes/:id` |  |
| Lớp học: thành viên | `/classes/:id` |  |
| Nộp bài tập | `/classes/:id/work/:workId` | Bài đã chấm thì không nộp lại được vì máy chủ không cho |
| Nhận xét của giáo viên | `/classes/:id/work/:workId` |  |
| Giáo viên: tổng quan lớp | `/classes/:id/teach` |  |
| Giáo viên: giao bài | `/classes/:id/teach` |  |
| Giáo viên: chấm bài | `/classes/:id/teach` | Chưa thử tải bản ghi âm lớn |
| Giáo viên: báo cáo tiến độ | `/classes/:id/teach` |  |

## Hồ sơ, cài đặt, gói, hỗ trợ (26)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| Hồ sơ | `/profile` |  |
| Hồ sơ, điện thoại | `/profile` |  |
| Đổi ảnh đại diện | `/profile?tab=info` |  |
| Thông tin cá nhân | `/profile?tab=info` | Đổi email đi qua Trợ giúp |
| Cài đặt học | `/profile?tab=learning` | Chưa có chọn ngôn ngữ giao diện vì bản tiếng Anh chưa dịch |
| Cài đặt thông báo | `/notifications?tab=preferences` | Không có cột email vì máy chủ không gửi email cho các nhóm này. Đẩy cần khóa VAPID |
| Quyền riêng tư | `/profile?tab=privacy` |  |
| Bảo mật | `/profile?tab=security` | Chưa thử liên kết Google thật |
| Xóa tài khoản | `/profile?tab=security` | Mới thử mở hộp xác nhận, chưa xóa thật |
| Thông báo | `/notifications` |  |
| Chưa có thông báo | `/notifications` |  |
| Tìm kiếm nhanh | `/search và Ctrl K` |  |
| Trợ lý AI, cửa sổ nhỏ | nút trợ lý ở góc | Không có nút đính kèm tệp vì máy chủ chưa nhận |
| Trợ lý AI, toàn màn hình | `/assistant` | Không có nút đính kèm tệp vì máy chủ chưa nhận |
| Dịch nhanh | `/translate` | Máy thử không ra được dịch vụ dịch, mới thấy trạng thái lỗi. Không có thẻ Tài liệu và Hình ảnh |
| Chọn gói trong ứng dụng | `/plans` | Giá để “Sắp có giá” cho tới khi điền trong trang quản trị |
| Hết lượt miễn phí hôm nay | tấm hết lượt, hiện ở chỗ dùng AI | Thử bằng dữ liệu giả |
| Thanh toán VietQR | `/checkout/:orderId` | Không có ô mã giảm giá vì máy chủ chưa có |
| Chờ xác nhận tiền | `/checkout/:orderId` |  |
| Thanh toán xong | `/checkout/:orderId` |  |
| Gói đăng ký | `/profile?tab=subscription` |  |
| Trợ giúp | `/support` |  |
| Gửi yêu cầu hỗ trợ | `/support/new` |  |
| Trao đổi với hỗ trợ | `/support/:id` |  |
| Mời cài ứng dụng | tấm mời ở góc dưới | Chưa thử cài trên điện thoại thật |
| Bài đã tải để học offline | `/offline` | Lưu từ và thẻ để xem, chưa lưu cả bài học |

## Nền tối và thành phần chung (6)

| Màn | Đường dẫn | Ghi chú |
| --- | --- | --- |
| Màu và chữ | src/app/globals.css |  |
| Thành phần giao diện | src/components/kit | Không có trang /ui riêng, thành phần nằm trong mã |
| Đường học: Tiếng Anh, chế độ tối | `/learn` |  |
| E03. Sắp xếp ô chữ: Việt sang Anh, chế độ tối | `/learn/lesson/:id` |  |
| Mặt sau thẻ, tự đánh giá, chế độ tối | `/review/session` |  |
| Danh sách trò chơi, chế độ tối | `/vocabulary/games` |  |

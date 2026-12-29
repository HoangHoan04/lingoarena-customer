/**
 * Nội dung trang giới thiệu từng kỳ thi. Số liệu đối chiếu với trang chính thức ghi ở `sources`, ngày `checked`.
 * Khi kỳ thi đổi cấu trúc thì sửa ở đây và ở `lib/exams.ts`.
 */
export type ExamGuide = {
  title: string;
  lead: string;
  parts: [name: string, count: string, time: string, detail: string][];
  score: string[];
  table?: { caption: string; columns: string[]; rows: string[][] };
  viet: [title: string, text: string][];
  faq: [q: string, a: string][];
  sources: [label: string, url: string][];
  checked: string;
};

export const EXAM_GUIDES: Record<string, ExamGuide> = {
  toeic: {
    title: "TOEIC: cấu trúc đề, thang điểm và cách ôn",
    lead: "TOEIC là bài thi tiếng Anh dùng trong công việc, do ETS tổ chức. Bản phổ biến nhất là TOEIC Nghe và Đọc: 200 câu trắc nghiệm, làm trong 120 phút, thang điểm từ 10 đến 990. Muốn có điểm Nói và Viết thì thi thêm hai bài riêng, mỗi bài chấm từ 0 đến 200 điểm.",
    parts: [
      ["Nghe", "100 câu", "45 phút", "Phần 1 đến phần 4"],
      ["Đọc", "100 câu", "75 phút", "Phần 5 đến phần 7"],
      ["Nói", "11 câu", "Khoảng 20 phút", "Bài thi riêng, 0 đến 200 điểm"],
      ["Viết", "8 câu", "Khoảng 60 phút", "Bài thi riêng, 0 đến 200 điểm"],
    ],
    score: ["Nghe và Đọc mỗi phần tối đa 495 điểm, cộng lại thành 990. ETS công bố mức điểm tối thiểu ứng với từng bậc CEFR như bảng dưới. Phải đạt cả hai cột thì mới tính là ở bậc đó."],
    table: {
      caption: "Điểm TOEIC tối thiểu theo bậc CEFR",
      columns: ["Bậc CEFR", "Nghe từ", "Đọc từ", "Tổng"],
      rows: [
        ["A1", "60", "60", "120"],
        ["A2", "110", "115", "225"],
        ["B1", "275", "275", "550"],
        ["B2", "400", "385", "785"],
        ["C1", "490", "455", "945"],
      ],
    },
    viet: [
      ["Đuôi từ trong bài nghe", "Tiếng Việt không có đuôi -s, -ed nên tai hay bỏ qua chúng. Tập nghe rồi chép lại câu ngắn, chú ý riêng phần đuôi."],
      ["Từ loại và thì ở phần 5", "Tiếng Việt không đổi dạng từ, nên câu chọn giữa decide, decision, decisive dễ mất điểm. Học từ mới theo cả họ từ."],
      ["Hết giờ ở phần 7", "Đọc câu hỏi trước rồi mới tìm trong bài. Tập với đồng hồ từ sớm."],
    ],
    faq: [
      ["TOEIC bao nhiêu điểm thì tương đương B1?", "Theo bảng đối chiếu của ETS, bậc B1 cần từ 275 điểm Nghe và từ 275 điểm Đọc, tổng cộng 550. Nếu một phần dưới 275 thì phần đó chưa đạt B1, dù tổng điểm cao hơn 550."],
      ["TOEIC thi trong bao lâu?", "Phần làm bài Nghe và Đọc là 120 phút: 45 phút nghe, 75 phút đọc. ETS cho biết cả buổi khoảng 2 tiếng rưỡi vì còn thời gian điền thông tin cá nhân."],
      ["Nên thi TOEIC hai kỹ năng hay bốn kỹ năng?", "Tùy nơi nhận chứng chỉ. Nhiều công ty chỉ hỏi Nghe và Đọc, một số trường yêu cầu đủ bốn kỹ năng. Hỏi rõ trước khi đăng ký, vì Nói và Viết là bài thi riêng."],
    ],
    sources: [
      ["ETS, TOEIC Listening and Reading", "https://www.ets.org/toeic/about/listening-reading.html"],
      ["ETS, TOEIC Speaking and Writing", "https://www.ets.org/toeic/about/speaking-writing.html"],
    ],
    checked: "2026-12-29",
  },
  ielts: {
    title: "IELTS Academic: cấu trúc đề, cách tính band và cách ôn",
    lead: "IELTS Academic là bài thi tiếng Anh bốn kỹ năng, thường dùng khi du học. Tổng thời gian khoảng 2 giờ 45 phút: Nghe 30 phút, Đọc 60 phút, Viết 60 phút và Nói 11 đến 14 phút. Kết quả tính theo band từ 0 đến 9, có nửa band, ví dụ 6.5.",
    parts: [
      ["Nghe", "40 câu", "Khoảng 30 phút", "4 phần, gồm hội thoại và độc thoại"],
      ["Đọc", "40 câu", "60 phút", "3 bài đọc học thuật, tổng 2.150 đến 2.750 từ"],
      ["Viết", "2 bài", "60 phút", "Bài 1 từ 150 từ, bài 2 từ 250 từ"],
      ["Nói", "3 phần", "11 đến 14 phút", "Nói trực tiếp với giám khảo, có ghi âm"],
    ],
    score: [
      "Nghe và Đọc: mỗi câu đúng được một điểm, rồi quy đổi ra band.",
      "Viết: giám khảo chấm theo bốn tiêu chí là hoàn thành yêu cầu, mạch lạc và liên kết, vốn từ, ngữ pháp. Bài 2 tính nặng gấp đôi bài 1.",
    ],
    viet: [
      ["Dịch từng chữ khi viết", "Câu nghĩ bằng tiếng Việt rồi dịch thường thiếu mạo từ, thiếu chủ ngữ hoặc nối hai câu bằng dấu phẩy. Viết câu ngắn, đủ chủ ngữ và động từ trước, rồi mới ghép."],
      ["Nuốt âm cuối khi nói", "Bỏ âm cuối làm like, light, line nghe giống nhau. Ghi âm rồi nghe lại, chỉ soi âm cuối."],
      ["Dành quá nhiều giờ cho bài viết 1", "Bài 2 nặng gấp đôi. Giữ khoảng 40 phút cho bài 2."],
    ],
    faq: [
      ["IELTS Academic thi bao lâu?", "Khoảng 2 giờ 45 phút cho cả bốn kỹ năng. Nghe 30 phút, Đọc 60 phút, Viết 60 phút, Nói 11 đến 14 phút."],
      ["Bài viết 1 và bài viết 2 bài nào quan trọng hơn?", "Bài 2. IELTS cho biết bài 2 đóng góp gấp đôi bài 1 vào điểm Viết, nên thời gian gợi ý là 20 phút cho bài 1 và 40 phút cho bài 2."],
      ["Phần Nghe và Đọc có bao nhiêu câu?", "Mỗi phần 40 câu, mỗi câu đúng được một điểm. Số câu đúng sau đó quy đổi ra band."],
    ],
    sources: [
      ["IELTS, IELTS Academic test", "https://ielts.org/organisations/ielts-for-organisations/test-types/ielts-academic-test"],
      ["British Council, IELTS test format", "https://takeielts.britishcouncil.org/take-ielts/test-format"],
    ],
    checked: "2026-12-29",
  },
  vstep: {
    title: "VSTEP bậc 3 đến 5: cấu trúc đề, thang điểm B1, B2, C1",
    lead: "VSTEP là kỳ thi đánh giá năng lực tiếng Anh theo khung 6 bậc của Việt Nam. Bài thi bậc 3 đến 5 gồm bốn kỹ năng, làm trong khoảng 172 phút, chấm thang 10. Từ 4,0 điểm đạt bậc 3 (B1), từ 6,0 đạt bậc 4 (B2), từ 8,5 đạt bậc 5 (C1).",
    parts: [
      ["Nghe", "35 câu", "Khoảng 40 phút", "3 phần: thông báo ngắn, hội thoại, bài giảng"],
      ["Đọc", "40 câu", "60 phút", "4 bài đọc, mỗi bài 10 câu"],
      ["Viết", "2 bài", "60 phút", "Thư từ 120 từ, bài luận từ 250 từ"],
      ["Nói", "3 phần", "12 phút", "Giao tiếp xã hội, thảo luận giải pháp, phát triển chủ đề"],
    ],
    score: ["Một đề dùng chung cho cả ba bậc, đạt bậc nào do điểm quyết định. Riêng phần Viết, bài thư chiếm một phần ba và bài luận chiếm hai phần ba số điểm."],
    table: {
      caption: "Điểm VSTEP và bậc năng lực",
      columns: ["Điểm", "Bậc", "Tương đương CEFR"],
      rows: [
        ["Dưới 4,0", "Chưa xếp bậc", "Không có"],
        ["4,0 đến 5,5", "Bậc 3", "B1"],
        ["6,0 đến 8,0", "Bậc 4", "B2"],
        ["8,5 đến 10", "Bậc 5", "C1"],
      ],
    },
    viet: [
      ["Bài luận chỉ kể, không lập luận", "Bài luận chiếm hai phần ba điểm Viết. Mỗi đoạn nên có một ý chính, một lý do và một ví dụ."],
      ["Phần nói thứ hai trả lời thiếu", "Đề đưa ba giải pháp. Cần chọn một, nói vì sao chọn và vì sao không chọn hai cách kia."],
      ["Dừng ở bài đọc khó", "Bốn bài đọc tính điểm như nhau, bài cuối thường khó hơn. Chia khoảng 15 phút mỗi bài rồi đi tiếp."],
    ],
    faq: [
      ["VSTEP bao nhiêu điểm thì đạt B2?", "Từ 6,0 đến 8,0 trên thang 10 là bậc 4, tương đương B2. Từ 4,0 đến 5,5 là bậc 3 (B1), từ 8,5 trở lên là bậc 5 (C1)."],
      ["Có phải đăng ký riêng đề B1, B2, C1 không?", "Không. Bài thi bậc 3 đến 5 dùng chung một đề, điểm của bạn quyết định bậc được cấp."],
      ["VSTEP thi những kỹ năng nào?", "Đủ bốn kỹ năng: Nghe khoảng 40 phút, Đọc 60 phút, Viết 60 phút và Nói 12 phút."],
    ],
    sources: [
      ["ĐHQG Hà Nội, VSTEP test format", "https://vstep.vnu.edu.vn/test-format/"],
      ["ĐHQG Hà Nội, VSTEP scores and levels", "https://vstep.vnu.edu.vn/scores-levels/"],
    ],
    checked: "2026-12-29",
  },
  aptis: {
    title: "Aptis ESOL General: cấu trúc đề, thang điểm và cách ôn",
    lead: "Aptis ESOL General là bài thi tiếng Anh trên máy tính của Hội đồng Anh. Bài thi có năm phần: Ngữ pháp và từ vựng, Nghe, Đọc, Viết, Nói, tổng cộng khoảng 162 phút. Mỗi kỹ năng chấm từ 0 đến 50 điểm và kèm một bậc CEFR riêng.",
    parts: [
      ["Ngữ pháp và từ vựng", "50 câu", "25 phút", "25 câu ngữ pháp, 25 câu từ vựng"],
      ["Nghe", "25 câu", "40 phút", "4 phần, được nghe một hoặc hai lần"],
      ["Đọc", "5 bài", "35 phút", "4 phần: chọn từ, sắp xếp câu, ghép ý kiến, ghép tiêu đề"],
      ["Viết", "4 phần", "50 phút", "Từ trả lời một từ tới thư trang trọng 120 đến 150 từ"],
      ["Nói", "4 phần", "12 phút", "Thông tin cá nhân, mô tả ảnh, so sánh ảnh, chủ đề trừu tượng"],
    ],
    score: [
      "Bốn kỹ năng đều có điểm số và bậc CEFR. Phần Ngữ pháp và từ vựng chỉ có điểm số, dùng để xét thêm khi một kỹ năng nằm sát ranh giới giữa hai bậc.",
      "Hội đồng Anh lưu ý không so điểm giữa các kỹ năng, vì ngưỡng lên bậc của mỗi kỹ năng khác nhau.",
    ],
    viet: [
      ["Lẫn thư thân mật với thư trang trọng", "Phần Viết cuối có hai thư về cùng một việc: gửi bạn 40 đến 50 từ, gửi người phụ trách 120 đến 150 từ. Người Việt hay dùng cùng một giọng cho cả hai."],
      ["Nói quá ngắn", "Phần lớn câu trả lời Nói chỉ có 30 đến 45 giây, nên dùng hết. Trả lời, nêu lý do, thêm một ví dụ."],
      ["Bỏ qua phần ngữ pháp", "Phần này không có bậc riêng nhưng có thể kéo bạn lên khi điểm kỹ năng sát ngưỡng."],
    ],
    faq: [
      ["Aptis thi bao lâu?", "Khoảng 162 phút: Ngữ pháp và từ vựng 25, Nghe 40, Đọc 35, Viết 50, Nói 12 phút."],
      ["Aptis chấm điểm thế nào?", "Mỗi kỹ năng từ 0 đến 50 điểm, kèm bậc CEFR. Thi đủ bốn kỹ năng thì có thêm bậc CEFR chung."],
      ["Phần Nghe được nghe mấy lần?", "Thí sinh có thể nghe một hoặc hai lần, tự bấm nghe lại trên máy."],
    ],
    sources: [["British Council, Aptis General test format overview 2023", "https://www.britishcouncil.uz/sites/default/files/aptis_general_test_format_overview_2023.pdf"]],
    checked: "2026-12-29",
  },
  hsk: {
    title: "HSK 3.0: cấu trúc đề mới từ 13/12/2026, số câu và điểm đạt",
    lead: "HSK là kỳ thi năng lực tiếng Trung dành cho người nước ngoài. Đề mới, thường gọi là HSK 3.0, áp dụng từ ngày 13/12/2026. HSK 1 có 40 câu, làm 32 phút, đạt từ 120 trên 200 điểm. HSK 2 đến 4 có thêm phần Viết, đạt từ 180 trên 300 điểm.",
    parts: [
      ["Nghe", "20 đến 40 câu", "12 đến 30 phút", "Tăng dần theo cấp"],
      ["Đọc", "20 đến 40 câu", "20 đến 40 phút", "Tăng dần theo cấp"],
      ["Viết", "2 đến 10 câu", "10 đến 45 phút", "Có từ HSK 2"],
    ],
    score: ["HSK 1 tính trên 200 điểm, các cấp 2 đến 6 tính trên 300 điểm. Với HSK 5 và 6, trang chính thức chưa nêu điểm đạt nên chúng tôi để là chưa công bố."],
    viet: [
      ["Dựa quá nhiều vào âm Hán Việt", "Vốn Hán Việt giúp đoán nghĩa nhanh, nhưng nhiều từ đã lệch nghĩa. Ví dụ 困难 là “khốn nạn” theo âm Hán Việt, nghĩa thật là khó khăn."],
      ["Lẫn thanh 1 với thanh 4", "Thanh 1 cao và ngang, thanh 4 rơi mạnh từ cao xuống. Tập theo cặp từ, ghi âm để so."],
      ["Chỉ học nhận mặt chữ", "Từ HSK 2 đã có phần Viết, nên cần tập viết chữ theo nét từ đầu."],
    ],
    faq: [
      ["HSK 3.0 áp dụng từ khi nào?", "Đề mới dùng chính thức từ ngày 13/12/2026. Tài liệu ôn theo đề cũ vẫn dùng để học từ được, nhưng số câu và thời gian đã khác."],
      ["HSK 1 cần bao nhiêu điểm để đạt?", "Từ 120 trên 200 điểm. Đề có 20 câu Nghe trong 12 phút và 20 câu Đọc trong 20 phút, chưa có phần Viết."],
      ["HSK 3 có mấy phần?", "Ba phần: Nghe 30 câu, Đọc 30 câu và Viết 10 câu. Đạt từ 180 trên 300 điểm."],
    ],
    sources: [["Trang thi tiếng Trung chính thức, HSK 3", "https://www.chinesetest.cn/HSK/3"]],
    checked: "2026-12-29",
  },
};

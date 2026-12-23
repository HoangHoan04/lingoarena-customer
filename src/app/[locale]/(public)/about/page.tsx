import LegalPage from "@/components/legal/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Giới thiệu",
  description: "LingoArena là nền tảng luyện tiếng Anh cho người Việt, tập trung vào TOEIC, IELTS, VSTEP và Aptis.",
};

export default function AboutPage() {
  return (
    <LegalPage
      title="Về LingoArena"
      showUpdatedAt={false}
      intro={
        <p>
          LingoArena là nền tảng luyện tiếng Anh cho người Việt, giúp bạn học đều mỗi ngày và chuẩn bị cho các kỳ thi
          TOEIC, IELTS, VSTEP và Aptis.
        </p>
      }
      sections={[
        {
          title: "Bạn có thể làm gì trên LingoArena",
          body: (
            <ul>
              <li>Học từ vựng bằng thẻ ghi nhớ lặp lại ngắt quãng và trò chơi ngắn.</li>
              <li>Ôn ngữ pháp theo chủ điểm, có ví dụ và bài tập.</li>
              <li>Luyện nghe, đọc, viết, nói và làm bài thi thử theo định dạng từng kỳ thi.</li>
              <li>Trò chuyện với trợ lý AI để luyện phản xạ và được sửa lỗi ngay.</li>
              <li>Đấu Arena với người học khác và theo dõi thứ hạng.</li>
              <li>Tham gia lớp học do giáo viên tạo bằng mã lớp.</li>
            </ul>
          ),
        },
        {
          title: "Cách chúng tôi làm nội dung",
          body: (
            <p>
              Câu hỏi và bài luyện do đội ngũ LingoArena biên soạn để mô phỏng định dạng thi. Đây không phải đề thi chính
              thức và LingoArena không liên kết với các đơn vị tổ chức kỳ thi.
            </p>
          ),
        },
        {
          title: "Liên hệ",
          body: (
            <p>
              Góp ý, báo lỗi hoặc hợp tác: <strong>{SUPPORT_EMAIL}</strong>.
            </p>
          ),
        },
      ]}
    />
  );
}

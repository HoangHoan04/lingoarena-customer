import LegalPage from "@/components/legal/LegalPage";
import { OPERATOR_NAME, SUPPORT_EMAIL } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Điều khoản dịch vụ",
  description:
    "Điều kiện sử dụng LingoArena: tài khoản, nội dung, trợ lý AI, hành vi bị cấm và giới hạn trách nhiệm.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <LegalPage
      title="Điều khoản dịch vụ"
      intro={
        <p>
          Khi tạo tài khoản hoặc sử dụng LingoArena, bạn đồng ý với các điều khoản dưới đây. Dịch vụ do {OPERATOR_NAME}{" "}
          vận hành. Nếu không đồng ý, vui lòng ngừng sử dụng.
        </p>
      }
      sections={[
        {
          title: "Tài khoản",
          body: (
            <ul>
              <li>Bạn cung cấp thông tin chính xác và tự bảo mật mật khẩu của mình.</li>
              <li>Mỗi người dùng một tài khoản; không chia sẻ hay mua bán tài khoản.</li>
              <li>Bạn chịu trách nhiệm với hoạt động diễn ra trong tài khoản của mình.</li>
              <li>Người dưới 16 tuổi cần sự đồng ý của cha mẹ hoặc người giám hộ.</li>
            </ul>
          ),
        },
        {
          title: "Nội dung học tập",
          body: (
            <p>
              Bài học, câu hỏi, đề luyện và tài liệu trên LingoArena chỉ dùng cho mục đích học tập cá nhân. Không sao
              chép, phát tán lại hoặc dùng cho mục đích thương mại khi chưa có sự đồng ý bằng văn bản. Đề luyện tập do
              chúng tôi biên soạn để mô phỏng định dạng thi, không phải đề thi chính thức của TOEIC, IELTS, VSTEP, Aptis hay
              HSK, và không có liên kết với các đơn vị tổ chức các kỳ thi đó.
            </p>
          ),
        },
        {
          title: "Trợ lý AI và chấm bài tự động",
          body: (
            <ul>
              <li>Câu trả lời, nhận xét và điểm do AI tạo ra chỉ mang tính tham khảo và có thể sai.</li>
              <li>Điểm dự đoán không thay thế kết quả của kỳ thi chính thức.</li>
              <li>Số lượt dùng AI mỗi ngày có thể bị giới hạn để đảm bảo công bằng và chi phí vận hành.</li>
              <li>Không nhập thông tin nhạy cảm (số giấy tờ, mật khẩu, thông tin tài chính) vào ô trò chuyện với AI.</li>
            </ul>
          ),
        },
        {
          title: "Nội dung do bạn tạo",
          body: (
            <p>
              Bạn giữ quyền với bài viết, bản ghi âm và nội dung bạn gửi lên. Bạn cho phép chúng tôi lưu trữ và xử lý nội
              dung đó để cung cấp tính năng chấm bài, phản hồi và thống kê tiến độ cho bạn. Bạn cam kết nội dung không vi
              phạm pháp luật hoặc quyền của người khác.
            </p>
          ),
        },
        {
          title: "Hành vi bị cấm",
          body: (
            <ul>
              <li>Gian lận trong đấu Arena, giải đấu, bảng xếp hạng hoặc bài kiểm tra (dùng công cụ tự động, nhiều tài khoản).</li>
              <li>Quấy rối, xúc phạm người dùng khác trong phòng luyện nói và lớp học.</li>
              <li>Tấn công, dò quét lỗ hổng, gửi lượng truy cập bất thường làm ảnh hưởng hệ thống.</li>
              <li>Thu thập dữ liệu tự động (scraping) nội dung hoặc thông tin người dùng.</li>
            </ul>
          ),
        },
        {
          title: "Tạm khoá và chấm dứt",
          body: (
            <p>
              Chúng tôi có thể tạm khoá hoặc xoá tài khoản vi phạm các điều khoản này. Bạn có thể ngừng sử dụng và xoá
              tài khoản bất cứ lúc nào trong trang Hồ sơ.
            </p>
          ),
        },
        {
          title: "Dịch vụ trả phí",
          body: (
            <p>
              Đường học, ôn tập, công cụ chữ Hán và từ điển được cung cấp miễn phí. Với gói trả phí, giá, quyền lợi và chính
              sách hoàn tiền được công bố rõ trước khi bạn thanh toán.
            </p>
          ),
        },
        {
          title: "Giới hạn trách nhiệm",
          body: (
            <p>
              Dịch vụ được cung cấp theo hiện trạng. Chúng tôi cố gắng duy trì hoạt động ổn định nhưng không cam kết
              dịch vụ không bao giờ gián đoạn hay không có lỗi. Chúng tôi không chịu trách nhiệm với kết quả thi thực tế
              của bạn.
            </p>
          ),
        },
        {
          title: "Thay đổi điều khoản và liên hệ",
          body: (
            <p>
              Khi điều khoản thay đổi đáng kể, chúng tôi sẽ thông báo trên trang hoặc qua email. Tiếp tục sử dụng sau
              thời điểm thay đổi nghĩa là bạn đồng ý với điều khoản mới. Liên hệ: <strong>{SUPPORT_EMAIL}</strong>.
            </p>
          ),
        },
      ]}
    />
  );
}

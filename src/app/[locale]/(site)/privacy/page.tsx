import LegalPage from "@/components/legal/LegalPage";
import { OPERATOR_NAME, SUPPORT_EMAIL } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Chính sách quyền riêng tư",
  description:
    "LingoArena thu thập dữ liệu gì, dùng vào việc gì, chia sẻ với ai và quyền của bạn với dữ liệu cá nhân.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Chính sách quyền riêng tư"
      intro={
        <p>
          Trang này giải thích {OPERATOR_NAME} thu thập những dữ liệu nào khi bạn dùng LingoArena, dùng vào việc gì,
          chia sẻ với ai và bạn có thể làm gì với dữ liệu của mình. Khi tạo tài khoản, bạn đồng ý với cách xử lý dữ
          liệu mô tả dưới đây.
        </p>
      }
      sections={[
        {
          title: "Dữ liệu chúng tôi thu thập",
          body: (
            <ul>
              <li>
                <strong>Thông tin tài khoản:</strong> email, tên hiển thị, mật khẩu (chỉ lưu dạng mã hoá một chiều),
                ảnh đại diện, số điện thoại nếu bạn tự nhập.
              </li>
              <li>
                <strong>Khi đăng nhập bằng Google hoặc Facebook:</strong> mã định danh tài khoản, email, tên và ảnh đại
                diện mà nhà cung cấp chia sẻ. Chúng tôi không nhận mật khẩu của các tài khoản đó.
              </li>
              <li>
                <strong>Dữ liệu học tập:</strong> bài làm, đáp án, điểm, tiến độ từ vựng và ngữ pháp, kết quả đấu
                Arena, lớp học bạn tham gia.
              </li>
              <li>
                <strong>Nội dung bạn tạo:</strong> bài viết gửi chấm, tin nhắn trò chuyện với trợ lý AI, bản ghi âm
                luyện nói, file bạn tải lên, yêu cầu hỗ trợ.
              </li>
              <li>
                <strong>Dữ liệu kỹ thuật:</strong> địa chỉ IP, loại trình duyệt, thời điểm đăng nhập, nhật ký lỗi, dùng
                để bảo mật và chống lạm dụng.
              </li>
            </ul>
          ),
        },
        {
          title: "Mục đích sử dụng",
          body: (
            <ul>
              <li>Cung cấp tính năng học, chấm bài, xếp hạng và lưu tiến độ của bạn.</li>
              <li>Gửi email cần thiết cho tài khoản như mã xác thực (OTP) và đặt lại mật khẩu.</li>
              <li>Phát hiện đăng nhập bất thường, chặn spam và lạm dụng hệ thống.</li>
              <li>Thống kê tổng hợp, không định danh, để cải thiện nội dung và sản phẩm.</li>
            </ul>
          ),
        },
        {
          title: "Giọng nói của bạn",
          body: (
            <p>
              Chúng tôi hỏi đồng ý riêng trước khi ghi âm lần đầu. Bản ghi dùng để chấm phát âm; bạn chọn có giữ lại để
              nghe hay không, và có thể xoá hoặc rút lại sự đồng ý trong <strong>Hồ sơ → Quyền riêng tư</strong>.
            </p>
          ),
        },
        {
          title: "Bên thứ ba xử lý dữ liệu",
          body: (
            <>
              <p>Để vận hành dịch vụ, một số dữ liệu được chuyển tới các nhà cung cấp sau:</p>
              <ul>
                <li>
                  <strong>OpenAI (hoặc nhà cung cấp AI tương đương):</strong> nội dung tin nhắn với trợ lý AI và bài
                  viết bạn gửi chấm, để tạo câu trả lời và nhận xét. Không gửi email hay tên của bạn kèm nội dung này.
                </li>
                <li>
                  <strong>Cloudinary:</strong> lưu trữ ảnh, âm thanh và file bạn tải lên.
                </li>
                <li>
                  <strong>Google, Facebook:</strong> xác thực khi bạn chọn đăng nhập bằng các tài khoản này.
                </li>
                <li>
                  <strong>Nhà cung cấp máy chủ và email:</strong> lưu trữ cơ sở dữ liệu và gửi email giao dịch.
                </li>
              </ul>
              <p>
                Một số nhà cung cấp đặt máy chủ ngoài Việt Nam. Chúng tôi không bán dữ liệu cá nhân và không chia sẻ cho
                mục đích quảng cáo.
              </p>
            </>
          ),
        },
        {
          title: "Cookie và lưu trữ trên trình duyệt",
          body: (
            <p>
              Trình duyệt lưu mã đăng nhập, ngôn ngữ và giao diện sáng/tối để bạn không phải đăng nhập lại mỗi lần. Chúng
              tôi không dùng cookie quảng cáo của bên thứ ba.
            </p>
          ),
        },
        {
          title: "Thời gian lưu trữ",
          body: (
            <ul>
              <li>Dữ liệu tài khoản và học tập được lưu trong thời gian tài khoản còn hoạt động.</li>
              <li>Khi bạn xoá tài khoản, dữ liệu định danh bị xoá ngay; kết quả học còn lại không gắn với danh tính.</li>
              <li>Bản sao lưu được giữ tối đa 30 ngày rồi tự xoá.</li>
              <li>Nhật ký kỹ thuật được xoay vòng và xoá dần theo dung lượng.</li>
            </ul>
          ),
        },
        {
          title: "Quyền của bạn",
          body: (
            <ul>
              <li>Xem và sửa thông tin cá nhân trong trang Hồ sơ.</li>
              <li>
                Xoá tài khoản bất cứ lúc nào tại <strong>Hồ sơ → Bảo mật → Xoá tài khoản</strong>.
              </li>
              <li>
                Tải bản sao dữ liệu của bạn tại <strong>Hồ sơ → Quyền riêng tư</strong>, hoặc gửi email cho chúng tôi.
              </li>
              <li>Khiếu nại về việc xử lý dữ liệu với chúng tôi hoặc cơ quan có thẩm quyền.</li>
            </ul>
          ),
        },
        {
          title: "Bảo mật",
          body: (
            <p>
              Kết nối được mã hoá HTTPS, mật khẩu được băm một chiều, quyền truy cập dữ liệu nội bộ được giới hạn theo
              vai trò. Không hệ thống nào an toàn tuyệt đối; nếu xảy ra sự cố ảnh hưởng tới dữ liệu của bạn, chúng tôi
              sẽ thông báo theo quy định pháp luật.
            </p>
          ),
        },
        {
          title: "Người dùng dưới 16 tuổi",
          body: (
            <p>
              Người dùng dưới 16 tuổi cần có sự đồng ý của cha mẹ hoặc người giám hộ trước khi tạo tài khoản. Nếu phát
              hiện tài khoản của trẻ em được tạo mà không có sự đồng ý này, vui lòng liên hệ để chúng tôi xoá. LingoArena
              không dành cho trẻ dưới 13 tuổi.
            </p>
          ),
        },
        {
          title: "Liên hệ",
          body: (
            <p>
              Mọi câu hỏi về quyền riêng tư, gửi email tới <strong>{SUPPORT_EMAIL}</strong>. Chúng tôi phản hồi trong
              vòng 7 ngày làm việc. Khi chính sách thay đổi đáng kể, chúng tôi sẽ thông báo trên trang hoặc qua email.
            </p>
          ),
        },
      ]}
    />
  );
}

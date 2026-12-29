import { Link } from "@/i18n/routing";
import LegalPage from "@/components/legal/LegalPage";
import { OPERATOR_NAME, SUPPORT_EMAIL } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Quy chế hoạt động",
  description:
    "Quy chế hoạt động của LingoArena: phạm vi dịch vụ, quy tắc cộng đồng, xử lý vi phạm và hỗ trợ người dùng.",
  path: "/operating",
});

export default function OperatingPage() {
  return (
    <LegalPage
      title="Quy chế hoạt động"
      intro={
        <p>
          Quy chế này mô tả cách LingoArena vận hành và các quy tắc chung cho người học, giáo viên và quản trị viên. Quy
          chế áp dụng cùng với <Link href="/terms" className="underline">Điều khoản dịch vụ</Link> và{" "}
          <Link href="/privacy" className="underline">Chính sách quyền riêng tư</Link>.
        </p>
      }
      sections={[
        {
          title: "Đơn vị vận hành và phạm vi",
          body: (
            <p>
              LingoArena do {OPERATOR_NAME} vận hành, cung cấp nội dung học tiếng Anh, tiếng Trung và luyện thi trực tuyến. Dịch vụ không cấp
              chứng chỉ có giá trị pháp lý và không thay thế các kỳ thi chính thức.
            </p>
          ),
        },
        {
          title: "Vai trò người dùng",
          body: (
            <ul>
              <li>
                <strong>Người học:</strong> học, làm bài, tham gia Arena và lớp học.
              </li>
              <li>
                <strong>Giáo viên:</strong> tạo lớp, giao bài, theo dõi tiến độ học viên trong lớp của mình.
              </li>
              <li>
                <strong>Quản trị viên:</strong> quản lý nội dung, xử lý báo cáo vi phạm và hỗ trợ người dùng.
              </li>
            </ul>
          ),
        },
        {
          title: "Quy tắc cộng đồng",
          body: (
            <ul>
              <li>Tôn trọng người khác trong phòng luyện nói, lớp học và bảng xếp hạng.</li>
              <li>Không đăng nội dung vi phạm pháp luật, thuần phong mỹ tục hoặc quyền sở hữu trí tuệ.</li>
              <li>Không gian lận, không dùng nhiều tài khoản để tăng hạng.</li>
            </ul>
          ),
        },
        {
          title: "Xử lý vi phạm",
          body: (
            <p>
              Tuỳ mức độ, tài khoản vi phạm có thể bị nhắc nhở, xoá kết quả gian lận, tạm khoá hoặc khoá vĩnh viễn. Bạn
              có thể gửi giải trình qua email hỗ trợ trong vòng 15 ngày kể từ khi nhận thông báo.
            </p>
          ),
        },
        {
          title: "Hỗ trợ và khiếu nại",
          body: (
            <p>
              Gửi yêu cầu trong mục Hỗ trợ khi đã đăng nhập, hoặc email <strong>{SUPPORT_EMAIL}</strong>. Chúng tôi phản
              hồi trong vòng 3 ngày làm việc.
            </p>
          ),
        },
      ]}
    />
  );
}

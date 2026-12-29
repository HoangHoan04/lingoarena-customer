import { H2, P } from "@/components/kit";
import { Link } from "@/i18n/routing";
import { Headphones, Layers, MessageCircle, Route, School, SpellCheck } from "lucide-react";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Giới thiệu",
  description:
    "LingoArena giúp người Việt học tiếng Anh, tiếng Trung mỗi ngày và chuẩn bị cho các kỳ thi.",
  path: "/about",
  image: "/og/trang/gioi-thieu",
});

const PARTS = [
  { icon: Route, t: "Học theo tuyến", d: "Bài 3 đến 5 phút, mở lần lượt, có thể thi vượt cấp." },
  { icon: Layers, t: "Từ vựng nhớ lâu", d: "Thẻ ghi nhớ lặp lại ngắt quãng và trò chơi ngắn." },
  { icon: SpellCheck, t: "Ngữ pháp theo chủ điểm", d: "Có ví dụ, lỗi người Việt hay mắc và bài tập." },
  {
    icon: Headphones,
    t: "Nghe, đọc, viết, nói",
    d: "Luyện từng kỹ năng và làm đề thi thử theo định dạng từng kỳ thi.",
  },
  { icon: MessageCircle, t: "Trò chuyện với AI", d: "Luyện phản xạ, được sửa lỗi ngay bằng tiếng Việt." },
  { icon: School, t: "Lớp học", d: "Vào lớp của giáo viên bằng mã lớp." },
];

export default function AboutPage() {
  return (
    <div className="px-5 sm:px-10 py-12 sm:py-18">
      <div className="max-w-300 w-full mx-auto flex flex-col gap-12">
        <div className="flex flex-col gap-5 max-w-200">
          <h1 className="font-heading tracking-[-0.01em] text-balance text-4xl sm:text-[52px] font-extrabold leading-[1.1]">Nền tảng ngoại ngữ làm cho người Việt</h1>
          <P className="text-lg">
            LingoArena giúp bạn học đều mỗi ngày và chuẩn bị cho các kỳ thi TOEIC, IELTS, VSTEP, Aptis và HSK. Mọi lời
            giải thích đều bằng tiếng Việt.
          </P>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-8">
          {PARTS.map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex flex-col gap-2.5 pt-5 border-t-3 border-ink">
              <Icon size={26} aria-hidden />
              <H2 className="text-xl">{t}</H2>
              <P>{d}</P>
            </div>
          ))}
        </div>
        <div className="flex items-center flex-wrap gap-6 lg:gap-10 p-6 sm:p-9 rounded-[28px] bg-ground items-start">
          <h2 className="font-heading tracking-[-0.01em] text-balance text-[28px] font-extrabold min-w-0 flex-[1_1_240px]">Cách chúng tôi làm nội dung</h2>
          <div className="min-w-0 flex-[2_1_320px] flex flex-col gap-3">
            <P className="text-base">
              Câu hỏi và bài luyện do đội ngũ LingoArena biên soạn để mô phỏng định dạng thi. Đây không phải đề thi
              chính thức và LingoArena không liên kết với các đơn vị tổ chức kỳ thi.
            </P>
            <P className="text-base">
              Bản nháp có thể do AI hỗ trợ, nhưng mọi bài đều qua người duyệt trước khi xuất bản.
            </P>
            <Link href="/sources" className="text-brand font-semibold">
              Xem nguồn dữ liệu và giấy phép
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

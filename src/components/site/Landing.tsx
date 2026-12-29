"use client";

import { Btn, ListRow, P, RouteLine, useMounted } from "@/components/kit";
import { Link, useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  ArrowRight,
  Flame,
  Languages,
  Mail,
  MessageCircleQuestion,
  Minus,
  Plus,
  Repeat2,
  School,
} from "lucide-react";
import { useEffect, useState } from "react";
import { SUPPORT_EMAIL } from "@/lib/site";
import { ContactForm } from "./ContactForm";
import { BigTitle, Section } from "./parts";

const STOPS = [
  { t: "Chào hỏi và tên", d: "Xong, đúng 94%", k: "done" },
  { t: "Gia đình của tôi", d: "Bài 4 trên 7", k: "now" },
  { t: "Đồ ăn, thức uống", d: "8 bài", k: "next" },
  { t: "Kiểm tra cuối phần A1", d: "Nối thẳng tới VSTEP, TOEIC", k: "end" },
];

function HeroRoute() {
  return (
    <div className="bg-night rounded-[28px] p-6 sm:p-7 text-on-night min-w-0 flex-[1_1_320px]" role="img" aria-label="Minh họa một tuyến học tiếng Anh A1">
      <div className="flex items-center justify-between pb-5">
        <span className="text-[15px] font-semibold">Tuyến Tiếng Anh, A1</span>
        <span className="flex items-center gap-1.5 text-[15px] font-bold">
          <Flame size={20} /> 12 ngày
        </span>
      </div>
      {STOPS.map(({ t, d, k }, i) => (
        <div key={t} className="flex items-center items-stretch gap-4.5">
          <div className="flex flex-col items-center w-6.5 flex-none">
            <span
              className={cn(
                "block rounded-full flex-none",
                k === "now"
                  ? "size-6.5 bg-night border-6 border-gold"
                  : k === "done"
                    ? "size-5.5 bg-gold"
                    : "size-5.5 bg-night border-4 border-night-2",
              )}
            />
            {i < 3 && <span className={cn("block w-1.75 min-w-0 flex-1 min-h-11", k === "done" ? "bg-gold" : "bg-night-2")} />}
          </div>
          <div className="flex flex-col gap-0.75 pb-7 min-w-0 flex-1">
            <span className={cn("font-heading tracking-[-0.01em] text-balance font-bold", k === "now" ? "text-2xl" : "text-[19px]")}>{t}</span>
            <span className="text-sm text-night-2">{d}</span>
            {k === "now" && (
              <div className="pt-2.5">
                <Btn kind="gold" size={44} href="/start/language">
                  Học thử bài này
                </Btn>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

const TRACKS = [
  {
    mark: "EN",
    name: "Tiếng Anh",
    desc: "A1 đến B1. Có bài riêng cho âm người Việt hay sai: /θ/, /ð/, âm cuối, trọng âm.",
    href: "/start/language?khoa=en",
    cur: 2,
  },
  {
    mark: "中",
    name: "Tiếng Trung",
    desc: "Nhập môn pinyin rồi HSK 1 đến HSK 3. Viết chữ theo nét, luyện thanh điệu, gợi nhớ bằng âm Hán Việt.",
    href: "/start/language?khoa=zh",
    cur: 1,
  },
];

const EXAMS = [
  ["TOEIC", "bg-brand", "Nghe, Đọc, Nói, Viết", "200 câu Nghe và Đọc, 120 phút", "/luyen-thi/toeic"],
  ["IELTS", "bg-ok", "Academic, 4 kỹ năng", "165 phút, giao diện thi máy", "/luyen-thi/ielts"],
  ["VSTEP", "bg-amber", "Bậc 3 đến bậc 5", "4 kỹ năng, thang 10", "/luyen-thi/vstep"],
  ["Aptis", "bg-violet", "5 phần thi", "Ngữ pháp và từ vựng, 4 kỹ năng", "/luyen-thi/aptis"],
  ["HSK", "bg-plum", "HSK 3.0", "Nghe, Đọc, Viết", "/luyen-thi/hsk"],
];

const FAQ = [
  [
    "Đường học có thật sự miễn phí không?",
    "Có. Toàn bộ bài học, ôn tập, công cụ chữ Hán và từ điển miễn phí, không giới hạn số bài. Bạn chỉ trả tiền nếu muốn dùng nhiều AI hoặc làm nhiều đề thi thử.",
  ],
  [
    "Tôi đã học rồi, có phải học lại từ đầu?",
    "Không. Bài xếp lớp khoảng 5 đến 8 phút đặt bạn vào đúng đơn vị. Trong lúc học, bạn cũng có thể thi vượt tới đơn vị sau bất cứ lúc nào.",
  ],
  [
    "Điểm dự đoán có thay được kết quả thi thật?",
    "Không. Điểm trên LingoArena là ước tính từ bài làm của bạn, giúp biết nên ôn phần nào. Chỉ đơn vị tổ chức thi mới cấp điểm và chứng chỉ chính thức.",
  ],
  [
    "Dữ liệu học của tôi dùng để làm gì?",
    "Để lưu tiến độ, xếp lịch ôn và chọn bài phù hợp với bạn. Chúng tôi không bán dữ liệu cá nhân. Bạn xem chi tiết ở trang Quyền riêng tư và xóa tài khoản được bất cứ lúc nào.",
  ],
  [
    "Tôi có thể học trên điện thoại và máy tính cùng lúc?",
    "Có. Bạn dùng cùng một tài khoản, tiến độ và chuỗi ngày được giữ chung. Trên điện thoại, bạn có thể thêm LingoArena vào màn hình chính như một ứng dụng.",
  ],
];

export function Landing() {
  const [openFaq, setOpenFaq] = useState(0);
  const authed = useAuthStore((s) => s.isAuthenticated);
  const mounted = useMounted();
  const router = useRouter();
  // Đã đăng nhập thì trang chủ là đường học.
  useEffect(() => {
    if (mounted && authed) router.replace("/learn");
  }, [mounted, authed, router]);

  return (
    <>
      <section className="px-5 sm:px-10 pt-10 sm:pt-14 pb-14 sm:pb-18">
        <div className="flex items-center flex-wrap gap-10 lg:gap-14 max-w-300 w-full mx-auto">
          <div className="min-w-0 flex-[1_1_400px] flex flex-col gap-6">
            <h1 className="font-heading tracking-[-0.01em] text-balance text-[40px] sm:text-[60px] font-extrabold leading-[1.05]">Mỗi ngày 10 phút, đi đến khi thi được.</h1>
            <P className="text-[17px] sm:text-lg max-w-135">
              Học tiếng Anh và tiếng Trung theo một tuyến rõ ràng: bài 3 đến 5 phút, giải thích bằng tiếng Việt, rồi nối
              thẳng sang TOEIC, IELTS, VSTEP, Aptis và HSK.
            </P>
            <div className="flex items-center flex-wrap gap-3">
              <Btn size={56} href="/start/language" iconRight={ArrowRight}>
                Bắt đầu học miễn phí
              </Btn>
              <Btn size={56} kind="sec" href="/placement-test">
                Kiểm tra trình độ
              </Btn>
            </div>
            <span className="text-sm text-ink-3 leading-[1.5]">
              Không cần thẻ thanh toán. Đường học miễn phí, không giới hạn số bài.
            </span>
          </div>
          <HeroRoute />
        </div>
      </section>

      <Section className="bg-ground">
        <div className="flex items-center flex-wrap gap-4 items-end justify-between">
          <BigTitle className="max-w-140">Hai tuyến học, một thói quen</BigTitle>
          <P className="max-w-95">Chọn một hoặc học song song. Tiến độ và chuỗi ngày tính chung.</P>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-6">
          {TRACKS.map((t) => {
            const plum = t.mark === "中";
            return (
              <Link
                key={t.name}
                href={t.href}
                className={cn("flex flex-col gap-5 p-6 sm:p-8 rounded-[28px] no-underline text-ink", plum ? "bg-plum-soft" : "bg-brand-soft")}
              >
                <div className="flex items-center gap-3.5">
                  <span className={cn("flex items-center justify-center size-13 flex-none rounded-[14px] text-on-brand text-xl font-bold", plum ? "bg-plum font-hanzi" : "bg-brand")}>{t.mark}</span>
                  <span className="font-heading tracking-[-0.01em] text-balance text-[28px] font-extrabold">{t.name}</span>
                </div>
                <p className="text-base leading-[1.6] text-ink-2">{t.desc}</p>
                <RouteLine total={5} current={t.cur} tone={plum ? "plum" : "brand"} />
                <span className={cn("flex items-center gap-1.5 font-semibold", plum ? "text-plum" : "text-brand")}>
                  Xem đường học <ArrowRight size={18} aria-hidden />
                </span>
              </Link>
            );
          })}
        </div>
      </Section>

      <Section>
        <BigTitle className="max-w-160">Sai thì được giải thích, không bị phạt</BigTitle>
        <div className="flex items-center flex-wrap gap-10 items-start">
          <div className="min-w-0 flex-[1_1_320px]">
            <ListRow
              icon={MessageCircleQuestion}
              title="Vì sao sai? Hỏi là có câu trả lời"
              desc="AI giải thích bằng tiếng Việt, dựa đúng câu bạn vừa làm."
            />
            <ListRow
              icon={Repeat2}
              tone="ok"
              title="Ôn đúng lúc sắp quên"
              desc="Lịch ôn FSRS tính riêng cho từng từ, từng chữ, từng cấu trúc."
            />
            <ListRow
              icon={Languages}
              tone="plum"
              title="Mượn vốn Hán Việt có sẵn"
              desc={
                <>
                  <span lang="zh-Hans" className="font-hanzi">
                    学习
                  </span>{" "}
                  đọc là “học tập”. Rất nhiều từ tiếng Trung bạn đã biết nghĩa.
                </>
              }
            />
            <ListRow
              icon={School}
              tone="violet"
              title="Thầy cô giao bài theo lớp"
              desc="Vào lớp bằng mã, làm bài, xem nhận xét ở một chỗ."
            />
          </div>
          <div className="min-w-0 flex-[1_1_320px] flex flex-col gap-4 p-6 sm:p-7 rounded-[28px] bg-ground">
            <span className="text-sm text-ink-3">Câu bạn chọn</span>
            <p className="text-xl font-semibold" lang="en">
              She <span className="text-bad line-through">go</span> to work by bus.
            </p>
            <div className="bg-surface rounded-[16px] p-4.5 flex flex-col gap-2">
              <span className="font-semibold text-[15px]">Vì sao là “goes”?</span>
              <P>
                Chủ ngữ “she” là ngôi thứ ba số ít nên động từ hiện tại đơn thêm -s hoặc -es. Tiếng Việt không chia động
                từ nên lỗi này rất hay gặp.
              </P>
            </div>
            <p className="text-xl font-semibold text-ok" lang="en">
              She goes to work by bus.
            </p>
          </div>
        </div>
      </Section>

      <Section className="bg-ground">
        <div className="flex items-center flex-wrap gap-4 items-end justify-between">
          <BigTitle className="max-w-140">Đổi chuyến sang kỳ thi khi bạn sẵn sàng</BigTitle>
          <Btn kind="sec" href="/luyen-thi">
            Xem tất cả đề
          </Btn>
        </div>
        <div className="flex flex-col bg-surface rounded-[24px] px-5 sm:px-6">
          {EXAMS.map(([n, bg, a, b, href]) => (
            <Link
              key={n}
              href={href}
              className="flex items-center flex-wrap gap-3 sm:gap-5 py-5 no-underline text-ink [&:not(:last-child)]:border-b border-line-2"
            >
              <span className={cn("w-3.5 h-10 rounded-full flex-none", bg)} />
              <span className="font-heading tracking-[-0.01em] text-balance text-2xl sm:text-[26px] font-extrabold w-27.5">{n}</span>
              <span className="text-[15px] font-medium min-w-0 flex-[1_1_160px]">{a}</span>
              <span className="text-[15px] text-ink-2 min-w-0 flex-[1_1_200px]">{b}</span>
              <ArrowRight size={20} aria-hidden className="hidden sm:block" />
            </Link>
          ))}
        </div>
      </Section>

      <Section>
        <div className="flex items-center flex-wrap items-start gap-8 lg:gap-12">
          <BigTitle className="min-w-0 flex-[1_1_280px]">Câu hỏi thường gặp</BigTitle>
          <div className="min-w-0 flex-[2_1_320px] flex flex-col">
            {FAQ.map(([q, a], i) => {
              const on = openFaq === i;
              return (
                <div key={q} className="flex flex-col gap-2.5 py-4.5 border-b border-line">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={on}
                      onClick={() => setOpenFaq(on ? -1 : i)}
                      className="flex items-center justify-between gap-3 w-full min-h-11 text-[17px] font-semibold text-left text-ink"
                    >
                      {q}
                      {on ? <Minus size={20} className="flex-none" aria-hidden /> : <Plus size={20} className="flex-none" aria-hidden />}
                    </button>
                  </h3>
                  {on && <P>{a}</P>}
                </div>
              );
            })}
          </div>
        </div>
      </Section>

      <Section className="bg-ground">
        <div className="flex items-center flex-wrap items-start gap-8 lg:gap-12">
          <div className="min-w-0 flex-[1_1_280px] flex flex-col gap-3.5">
            <BigTitle>Liên hệ</BigTitle>
            <P>Góp ý, báo lỗi hoặc hợp tác với trung tâm. Chúng tôi trả lời trong 3 ngày làm việc.</P>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="flex items-center gap-2.5 text-[15px] text-ink">
              <Mail size={20} aria-hidden />
              {SUPPORT_EMAIL}
            </a>
          </div>
          <ContactForm />
        </div>
      </Section>

      <section className="px-5 sm:px-10 py-14 sm:py-18 bg-brand text-on-brand">
        <div className="flex items-center flex-wrap justify-between gap-6 max-w-300 w-full mx-auto">
          <h2 className="font-heading tracking-[-0.01em] text-balance text-3xl sm:text-[40px] font-extrabold leading-[1.15] max-w-160">Ga đầu tiên cách bạn đúng một bài.</h2>
          <Btn kind="gold" size={56} href="/start/language">
            Làm bài đầu tiên
          </Btn>
        </div>
      </section>
    </>
  );
}

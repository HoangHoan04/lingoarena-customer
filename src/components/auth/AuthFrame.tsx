import { Logo } from "@/components/kit";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export const AUTH_SIDES = {
  login: { title: "Học tiếp từ đúng chỗ bạn dừng", steps: ["Đăng nhập", "Ôn thẻ đến hạn", "Làm bài tiếp theo"] },
  register: {
    title: "Ba bước là vào bài đầu tiên",
    steps: ["Tạo tài khoản", "Chọn ngôn ngữ và mục tiêu", "Học bài 1 hoặc kiểm tra trình độ"],
  },
  forgot: { title: "Lấy lại tài khoản trong một phút", steps: ["Nhập email", "Nhập mã 6 số", "Đặt mật khẩu mới"] },
};

/** Khung trang tài khoản: cột tối kể các bước, cột sáng chứa biểu mẫu. */
export function AuthFrame({
  side,
  step = 0,
  children,
}: {
  side: keyof typeof AUTH_SIDES;
  step?: number;
  children: ReactNode;
}) {
  const { title, steps } = AUTH_SIDES[side];
  return (
    <div className="flex flex-col lg:flex-row min-h-dvh bg-surface text-ink">
      <aside className="bg-night text-on-night px-5 py-4 lg:p-12 flex flex-col gap-8 lg:flex-1">
        <Link href="/" className="no-underline self-start" aria-label="LingoArena, trang chủ">
          <Logo size={32} className="text-on-night" />
        </Link>
        <div className="hidden lg:flex min-w-0 flex-1 flex-col justify-center gap-7">
          <h2 className="font-heading tracking-[-0.01em] text-balance text-[40px] font-extrabold leading-[1.12]">{title}</h2>
          <ol className="flex flex-col">
            {steps.map((x, i) => (
              <li key={x} className="flex items-center items-stretch gap-4.5">
                <div className="flex flex-col items-center w-5.5 flex-none" aria-hidden>
                  <span className={cn("block size-5.5 flex-none rounded-full", i <= step ? "bg-gold" : "border-4 border-night-2")} />
                  {i < steps.length - 1 && (
                    <span className={cn("block w-1.5 min-w-0 flex-1 min-h-9", i < step ? "bg-gold" : "bg-night-2")} />
                  )}
                </div>
                <p
                  className={cn("text-base leading-[1.5] pb-6", i === step ? "font-semibold" : "text-night-2")}
                  aria-current={i === step ? "step" : undefined}
                >
                  {x}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </aside>
      <main className="flex items-center justify-center px-5 py-8 sm:p-12 lg:flex-1">
        <div className="w-full max-w-110 flex flex-col gap-6">
          {children}
          <div className="flex items-center flex-wrap gap-4 pt-3 text-sm">
            <Link href="/terms" className="text-ink-3">
              Điều khoản
            </Link>
            <Link href="/privacy" className="text-ink-3">
              Quyền riêng tư
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

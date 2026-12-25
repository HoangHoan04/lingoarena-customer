"use client"; // Error boundary phải là Client Component

import { ErrorScreen } from "@/components/site/ErrorScreen";
import "./globals.css";

// Chỉ hiện khi lỗi xảy ra ở layout gốc; phải tự có thẻ html và body.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="vi">
      <body>
        <ErrorScreen
          art="paused"
          code="Mã lỗi 500"
          title="Tàu đang dừng ngoài dự kiến"
          desc="Lỗi nằm ở phía chúng tôi. Bạn thử lại sau ít phút."
          actions={
            <button type="button" onClick={() => retry()} className="h-12 px-5 rounded-[14px] text-base font-semibold bg-brand text-on-brand">
              Thử lại
            </button>
          }
        />
      </body>
    </html>
  );
}

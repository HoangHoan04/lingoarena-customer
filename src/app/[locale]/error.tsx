"use client"; // Error boundary phải là Client Component

import { Btn } from "@/components/kit";
import { ErrorScreen } from "@/components/site/ErrorScreen";
import { Flag, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const [at] = useState(() =>
    new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }).format(
      new Date(),
    ),
  );
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorScreen
      art="paused"
      code={`Mã lỗi 500, ${at}`}
      title="Tàu đang dừng ngoài dự kiến"
      desc="Lỗi nằm ở phía chúng tôi. Câu trả lời đã ghi trên máy sẽ tự gửi lại khi kết nối ổn."
      actions={
        <>
          <Btn icon={RotateCw} onClick={() => retry()}>
            Thử lại
          </Btn>
          <Btn kind="sec" icon={Flag} href="/support/new">
            Báo lỗi
          </Btn>
        </>
      }
    />
  );
}

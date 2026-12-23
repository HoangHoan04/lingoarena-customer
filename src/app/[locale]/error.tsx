"use client"; // Error boundary phải là Client Component

import { useEffect } from "react";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md text-center space-y-4">
        <p className="text-5xl">😵</p>
        <h1 className="text-2xl font-black">Có lỗi xảy ra</h1>
        <p className="text-sm text-muted-foreground">
          Trang này gặp sự cố khi tải. Bạn thử lại, nếu vẫn lỗi hãy quay về trang chủ hoặc báo cho chúng tôi trong mục Hỗ trợ.
        </p>
        <div className="flex justify-center gap-2">
          <button
            onClick={() => retry()}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-sm"
          >
            Thử lại
          </button>
          <a href="/" className="px-4 py-2 rounded-xl border border-border font-bold text-sm">
            Về trang chủ
          </a>
        </div>
      </div>
    </div>
  );
}

"use client";

import { Btn } from "@/components/kit";
import { ErrorScreen } from "@/components/site/ErrorScreen";
import { Search } from "lucide-react";

export default function NotFound() {
  return (
    <ErrorScreen
      art="missing"
      code="Mã lỗi 404"
      title="Tuyến này không có ga bạn tìm"
      desc="Trang có thể đã đổi địa chỉ hoặc bị gỡ. Quay lại đường học hoặc tìm bằng tên."
      actions={
        <>
          <Btn href="/learn">Về đường học</Btn>
          <Btn kind="sec" icon={Search} href="/search">
            Tìm kiếm
          </Btn>
        </>
      }
    />
  );
}

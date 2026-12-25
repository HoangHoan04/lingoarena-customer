import { ErrorScreen } from "@/components/site/ErrorScreen";

/** Đường dẫn sai nằm ngoài cây ngôn ngữ, nên dùng thẻ a thường. */
export default function RootNotFound() {
  return (
    <ErrorScreen
      art="missing"
      code="Mã lỗi 404"
      title="Tuyến này không có ga bạn tìm"
      desc="Trang có thể đã đổi địa chỉ hoặc bị gỡ. Quay lại đường học để đi tiếp."
      actions={
        <a href="/learn" className="flex items-center h-12 px-5 rounded-[14px] text-base font-semibold no-underline bg-brand text-on-brand">
          Về đường học
        </a>
      }
    />
  );
}

import { P } from "@/components/kit";
import { Link } from "@/i18n/routing";

/** Ai soạn, sửa lần cuối khi nào, lấy dữ liệu từ đâu. */
export function Credit({ updatedAt }: { updatedAt?: string | null }) {
  const d = updatedAt ? new Date(updatedAt) : null;
  return (
    <P className="text-sm text-ink-3">
      Biên soạn: LingoArena.
      {d && !Number.isNaN(+d) && (
        <>
          {" "}
          Cập nhật <time dateTime={d.toISOString().slice(0, 10)}>{d.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</time>.
        </>
      )}{" "}
      <Link href="/sources" className="text-ink-2 underline">
        Nguồn dữ liệu và giấy phép
      </Link>
    </P>
  );
}

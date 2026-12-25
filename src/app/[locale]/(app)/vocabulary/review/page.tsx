import { redirect } from "next/navigation";

/** Trang ôn từ cũ, đã gộp vào Ôn tập. */
export default function Page() {
  redirect("/review");
}

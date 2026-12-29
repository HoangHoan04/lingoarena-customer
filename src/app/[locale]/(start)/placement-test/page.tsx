import { PlacementIntro } from "@/components/start/Placement";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Kiểm tra trình độ tiếng Anh, tiếng Trung miễn phí",
  description:
    "Bài xếp lớp khoảng 5 đến 8 phút, giải thích bằng tiếng Việt. Làm xong biết mình đang ở trình độ nào và nên bắt đầu từ bài nào.",
  path: "/placement-test",
  image: "/og/trang/xep-lop",
});

export default function Page() {
  return <PlacementIntro />;
}

import { PriceTable } from "@/components/billing/PriceTable";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Bảng giá",
  description:
    "Đường học miễn phí, không giới hạn số bài. Gói Plus và Pro mở thêm AI chấm bài và đề thi thử.",
  path: "/pricing",
  image: "/og/trang/bang-gia",
});

export default function PricingPage() {
  return (
    <div className="px-5 sm:px-10 py-10 sm:py-16 bg-ground min-w-0 flex-1">
      <div className="max-w-300 w-full mx-auto">
        <PriceTable />
      </div>
    </div>
  );
}

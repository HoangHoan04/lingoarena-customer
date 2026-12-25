import { PriceTable } from "@/components/billing/PriceTable";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bảng giá",
  description: "Đường học miễn phí, không giới hạn số bài. Gói Plus và Pro mở thêm AI chấm bài và đề thi thử.",
};

export default function PricingPage() {
  return (
    <div className="px-5 sm:px-10 py-10 sm:py-16 bg-ground min-w-0 flex-1">
      <div className="max-w-300 w-full mx-auto">
        <PriceTable />
      </div>
    </div>
  );
}

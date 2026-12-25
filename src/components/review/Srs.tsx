"use client";

import { Btn, Card, H3, P, RouteLine } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { useReviewSummary } from "./ReviewHome";

const TIPS = [
  ["Trả lời thật lòng", "Bấm “Quên” khi quên. Lịch chỉ đúng khi câu trả lời đúng."],
  ["Ôn hết thẻ đến hạn trước khi học mới", "Thẻ dồn lại càng lâu thì càng khó nhớ."],
  ["Mục sai trong bài học tự vào lịch", "Bạn không cần tạo thẻ bằng tay."],
];

export function SrsView() {
  const due = useReviewSummary().data?.due ?? 0;
  return (
    <>
      <PageHead back="/review" title="Vì sao thẻ quay lại đúng lúc?" />
      <div className="flex flex-col gap-6 max-w-200">
        <Card className="flex flex-col gap-4 sm:p-8">
          <P className="text-[17px] text-ink">Mỗi lần bạn nhớ đúng, khoảng cách tới lần sau dài ra. Mỗi lần quên, thẻ quay lại sớm hơn.</P>
          <div className="py-3.5">
            <RouteLine total={6} current={6} tone="violet" dot={20} thickness={7} />
            <div className="flex items-center justify-between gap-1 pt-3 text-[13px] sm:text-sm font-semibold text-center">
              {["Hôm nay", "1 ngày", "3 ngày", "8 ngày", "21 ngày", "2 tháng"].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
          <p className="text-sm text-ink-3">Đây là ví dụ. Khoảng cách thật được tính riêng cho từng thẻ của bạn.</p>
        </Card>
        <Card className="py-2 sm:py-2">
          {TIPS.map(([a, b]) => (
            <div key={a} className="flex flex-col gap-1 py-3.5 border-b border-line-2 last:border-b-0">
              <H3>{a}</H3>
              <P>{b}</P>
            </div>
          ))}
        </Card>
        <div>
          <Btn href={due ? "/review/session" : "/review"}>{due ? `Ôn ${due} thẻ hôm nay` : "Về Ôn tập"}</Btn>
        </div>
      </div>
    </>
  );
}

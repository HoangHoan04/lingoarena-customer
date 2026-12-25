import type { Plan } from "@/types/v2";

/** Quyền lợi theo đặc tả 2.0, dùng khi chưa đọc được bảng gói từ API. Giá để trống tới khi được đặt. */
export const DEFAULT_PLANS: Plan[] = [
  {
    code: "FREE",
    name: "Miễn phí",
    tagline: "Đủ để học mỗi ngày từ A1 đến B1, HSK 1 đến HSK 3.",
    priceMonthly: 0,
    priceYearly: 0,
    purchasable: false,
    quotas: {
      aiExplainPerDay: 5,
      aiMessagesPerDay: 10,
      pronunciationPerDay: 5,
      examsPerMonth: 1,
      ads: true,
      offline: false,
      detailedReport: false,
    },
  },
  {
    code: "PLUS",
    name: "Plus",
    tagline: "Cho người học đều và muốn hỏi AI thoải mái.",
    priceMonthly: null,
    priceYearly: null,
    purchasable: false,
    quotas: {
      aiExplainPerDay: null,
      aiMessagesPerDay: 100,
      pronunciationPerDay: null,
      examsPerMonth: 4,
      ads: false,
      offline: true,
      detailedReport: false,
    },
  },
  {
    code: "PRO",
    name: "Pro",
    tagline: "Cho người sắp thi, cần đề và bài chấm không giới hạn.",
    priceMonthly: null,
    priceYearly: null,
    purchasable: false,
    quotas: {
      aiExplainPerDay: null,
      aiMessagesPerDay: 300,
      pronunciationPerDay: null,
      examsPerMonth: null,
      ads: false,
      offline: true,
      detailedReport: true,
    },
  },
];

const per = (n: number | null, unit: string, when: string) => (n == null ? "Không giới hạn" : `${n} ${unit} mỗi ${when}`);

export const QUOTA_ROWS: [string, (p: Plan) => string][] = [
  ["Đường học, ôn tập, chữ Hán, từ điển", () => "Không giới hạn"],
  ["Quảng cáo", (p) => (p.quotas.ads ? "Nhẹ, chỉ sau bài" : "Không")],
  ["Hỏi AI “Vì sao sai?”", (p) => per(p.quotas.aiExplainPerDay, "lần", "ngày")],
  ["Hội thoại AI", (p) => per(p.quotas.aiMessagesPerDay, "tin", "ngày")],
  ["Chấm phát âm", (p) => per(p.quotas.pronunciationPerDay, "câu", "ngày")],
  [
    "Đề thi thử, chấm viết và nói",
    (p) => per(p.quotas.examsPerMonth, "đề", "tháng") + (p.quotas.detailedReport ? ", báo cáo chi tiết" : ""),
  ],
  ["Học offline trên app", (p) => (p.quotas.offline ? "Có" : "Không")],
];

export const vnd = (n: number) => `${n.toLocaleString("vi-VN")} đ`;

export const PLAN_NAME = { FREE: "Miễn phí", PLUS: "Plus", PRO: "Pro" } as const;

import type { Mood, Who } from "./motion";

export type Milestone = {
  days: 7 | 30 | 100;
  title: string;
  text: string;
  sky: [string, string];
  ink: string;
  scene: number;
  beads: { cols: number; size: number; gap: number };
  cast: { who: Who; mood: Mood }[];
  /** Cỡ nhân vật và khoảng giãn trên thẻ chia sẻ. */
  scale: number;
  spread: number;
};

export const MILESTONES: Milestone[] = [
  {
    days: 7,
    title: "Trọn một tuần",
    text: "Bảy ngày liền không lỡ chuyến nào.",
    sky: ["#FFD978", "#FFF3D6"],
    ink: "#16213F",
    scene: 0,
    beads: { cols: 7, size: 26, gap: 12 },
    cast: [{ who: "nghe", mood: "mung" }],
    scale: 1.05,
    spread: 0,
  },
  {
    days: 30,
    title: "Tròn một tháng",
    text: "Ba mươi ngày, việc học đã thành nếp của bạn. Cô Mai và Bin cũng ra đón.",
    sky: ["#4A2A6B", "#E58A6E"],
    ink: "#FFFFFF",
    scene: 3,
    beads: { cols: 10, size: 16, gap: 8 },
    cast: [{ who: "mai", mood: "vui" }, { who: "nghe", mood: "mung" }, { who: "bin", mood: "mung" }],
    scale: 0.88,
    spread: 30,
  },
  {
    days: 100,
    title: "Một trăm ngày",
    text: "Cả đoàn ra tận ga đón bạn.",
    sky: ["#0B1233", "#2B417E"],
    ink: "#FFFFFF",
    scene: 5,
    beads: { cols: 20, size: 9, gap: 5 },
    cast: [{ who: "khoa", mood: "covu" }, { who: "mai", mood: "vui" }, { who: "nghe", mood: "mung" }, { who: "bin", mood: "mung" }, { who: "sau", mood: "vui" }, { who: "my", mood: "vui" }],
    scale: 0.62,
    spread: 14,
  },
];
export const milestoneAt = (days: number) => MILESTONES.find((m) => m.days === days);

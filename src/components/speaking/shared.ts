import type { RoomUser } from "@/hooks/useSpeakingRoom";
import type { AuthSessionUser } from "@/lib/auth";
import type { ConversationRecord } from "@/types/conversation";

export type Pass = { name: string; title: string; topic: string; code: string; icebreakers: string[] };
const key = (id: string) => `la-room-${id}`;
/** Thông tin mang theo khi bước vào phòng, chỉ sống trong thẻ trình duyệt này. */
export const pass = {
  get: (id: string): Pass | null => JSON.parse(sessionStorage.getItem(key(id)) ?? "null"),
  set: (id: string, p: Pass) => sessionStorage.setItem(key(id), JSON.stringify(p)),
};
const NAME = "la-room-name";
export const roomName = {
  get: (u: AuthSessionUser | null) => (typeof window === "undefined" ? "" : localStorage.getItem(NAME)) || u?.fullName || u?.name || "",
  set: (n: string) => localStorage.setItem(NAME, n),
};
export const codeOf = (id: string) => id.slice(0, 8).toUpperCase();
export const toUser = (u: AuthSessionUser | null, name: string): RoomUser => ({ id: u?.id ?? "", username: `u-${(u?.id ?? "").slice(0, 12)}`, name, avatarUrl: u?.avatarUrl || undefined });
export const titleOf = (c: ConversationRecord) => c.title || "Phòng luyện nói";

export const TOPICS: Record<string, string[]> = {
  "Chuyện hằng ngày": ["What did you do last weekend?", "What do you usually have for breakfast?", "Tell us about your best friend.", "What makes you happy after a long day?"],
  "Công việc": ["What do you do for work?", "Tell us about a hard day at work.", "What is your dream job?", "How do you prepare for an interview?"],
  "Du lịch": ["Which place do you want to visit next?", "Tell us about your last trip.", "What do you always pack?", "Beach or mountains? Why?"],
  "Luyện thi": ["Describe a person who helped you.", "Describe a skill you want to learn.", "Do people read less than before? Why?", "Describe a place you like in your city."],
  "Phim và nhạc": ["What film made you cry?", "Which song do you know by heart?", "Do you like to watch films alone?", "Who is your favourite singer?"],
  "Tiếng Trung": ["你周末做什么？", "你喜欢吃什么？", "你家有几口人？", "你为什么学中文？"],
};

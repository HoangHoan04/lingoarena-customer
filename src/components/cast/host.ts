import type { CourseTone } from "@/lib/lang";
import type { ExType } from "@/types/v2";
import { createContext } from "react";
import type { Who } from "./motion";

const TALKS: ExType[] = ["E11", "E12", "E13"];

/** Ai dẫn câu này: Khoa coi thi, Tiểu Mỹ dạy tiếng Trung, còn lại là Nghé. */
export const hostOf = (type: ExType | undefined, tone: CourseTone, test: boolean): Who =>
  test ? "khoa" : tone === "plum" && !(type && TALKS.includes(type)) ? "my" : "nghe";
/** Người đối thoại trong câu hội thoại. */
export const partnerOf = (tone: CourseTone): Who => (tone === "plum" ? "my" : "sau");

/** Nhân vật của câu đang làm. `away`: đã xuống thanh kết quả nên ẩn ở đề bài. */
export const CastCtx = createContext<{ host: Who; partner: Who; away: boolean } | null>(null);

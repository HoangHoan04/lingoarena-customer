"use client";

import { IconBtn, type Tone } from "@/components/kit";
import { hasHan } from "@/lib/lang";
import { speak } from "@/lib/speech";
import { formatIpa, resolveMediaUrl } from "@/lib/vocab";
import type { VocabDeck, VocabWord } from "@/types/vocabulary";
import { BriefcaseBusiness, GraduationCap, HeartPulse, House, Languages, Leaf, Layers, Plane, Utensils, Volume2, type LucideIcon } from "lucide-react";

const POS: Record<string, string> = {
  noun: "danh từ",
  verb: "động từ",
  adjective: "tính từ",
  adverb: "trạng từ",
  phrase: "cụm từ",
  preposition: "giới từ",
  conjunction: "liên từ",
  pronoun: "đại từ",
  idiom: "thành ngữ",
};
export const posVi = (p?: string | null) => (p ? POS[p.toLowerCase()] || p : "");

const COVER: [RegExp, LucideIcon, Tone][] = [
  [/hsk|trung|hán/i, Languages, "plum"],
  [/toeic|công việc|văn phòng|business|office/i, BriefcaseBusiness, "violet"],
  [/môi trường|thiên nhiên|environment|nature/i, Leaf, "ok"],
  [/du lịch|sân bay|travel|airport/i, Plane, "amber"],
  [/gia đình|nhà|family|home/i, House, "brand"],
  [/giáo dục|vstep|trường|education|school/i, GraduationCap, "bad"],
  [/ăn|food|món/i, Utensils, "amber"],
  [/sức khỏe|health/i, HeartPulse, "bad"],
];
const TONES: Tone[] = ["brand", "violet", "ok", "amber", "bad"];

/** Bìa bộ thẻ vẽ bằng biểu tượng theo chủ đề, không cần ảnh. */
export function deckLook(d: Pick<VocabDeck, "title" | "slug">): { icon: LucideIcon; tone: Tone } {
  const hit = COVER.find(([re]) => re.test(d.title));
  if (hit) return { icon: hit[1], tone: hit[2] };
  return { icon: Layers, tone: TONES[[...d.slug].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length] };
}

export const hearWord = (w: Pick<VocabWord, "headword" | "audioUsUrl" | "audioUkUrl">, uk?: boolean) => {
  const url = uk ? w.audioUkUrl || w.audioUsUrl : w.audioUsUrl || w.audioUkUrl;
  speak(w.headword, hasHan(w.headword) ? "zh-Hans" : "en", { url: resolveMediaUrl(url) || undefined });
};

export const HearBtn = ({ word, size, className }: { word: VocabWord; size?: 36 | 40 | 44 | 52 | 64; className?: string }) => (
  <IconBtn icon={Volume2} label={`Nghe ${word.headword}`} size={size} iconSize={size ? Math.round(size * 0.46) : undefined} className={className} onClick={() => hearWord(word)} />
);
export { formatIpa };

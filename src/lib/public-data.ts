import "server-only";
import type { VideoCourse } from "@/types/v2";
import type { GrammarTopic } from "@/types/grammar";
import type { VocabDeck, VocabWord } from "@/types/vocabulary";
import { cache } from "react";
import { serverGet, serverPage } from "./server-api";
import { examplesOf } from "./grammarQuiz";

export type WordLink = { slug: string; headword: string; meaningVi: string; cefrLevel?: string | null };
export type WordPageData = {
  slug: string;
  isIndexed: boolean;
  updatedAt?: string;
  entries: VocabWord[];
  others: { headword: string; meaningVi: string }[];
  more: WordLink[];
};

const enc = encodeURIComponent;
export const getWords = cache(async () => (await serverGet<(WordLink & { updatedAt: string })[]>("/user/seo/words")) ?? []);
export const getWordPage = cache((slug: string) => serverGet<WordPageData>(`/user/seo/words/${enc(slug)}`));
export const getWordById = cache((id: string) => serverGet<VocabWord>(`/user/vocabulary/words/${enc(id)}`));
export const getTopics = cache(async () => (await serverPage<GrammarTopic & { updatedAt?: string }>("/user/grammar/topics/pagination", 200)).data);
export const getTopic = cache((slug: string) => serverGet<GrammarTopic & { updatedAt?: string }>(`/user/grammar/topics/by-slug/${enc(slug)}`));
export const getDecks = cache(() => serverPage<VocabDeck & { updatedAt?: string }>("/user/vocabulary/decks/pagination", 24));
export const getDeck = cache((slug: string) => serverGet<VocabDeck>(`/user/vocabulary/decks/by-slug/${enc(slug)}`));
export const getCourses = cache(() => serverPage<VideoCourse & { updatedAt?: string }>("/user/course/pagination", 100));
export const getCourse = cache((slug: string) => serverGet<VideoCourse>(`/user/course/by-slug/${enc(slug)}`));

/** Bài ngữ pháp đủ để đưa lên Google: có cấu trúc đã duyệt, có cách dùng và từ hai ví dụ. */
export const topicReady = (t: GrammarTopic) =>
  (t.structures ?? []).some((s) => (s as { reviewStatus?: string }).reviewStatus === "APPROVED" && !!s.usageContent?.trim() && examplesOf(s).filter((e) => !e.isNegativeExample).length >= 2);
export const deckReady = (d: VocabDeck) => d.itemCount >= 8 && `${d.visibility} ${d.ownerType}`.toUpperCase() === "PUBLIC SYSTEM";
export const courseReady = (c: VideoCourse) => (c.lessonCount ?? (c.sections ?? []).reduce((n, s) => n + s.lessons.length, 0)) > 0;

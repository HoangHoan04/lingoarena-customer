import { courseReady, getCourses, getDecks, getTopic, getTopics, getWords, deckReady, topicReady } from "@/lib/public-data";
import { EXAM_GUIDES } from "@/lib/exam-guide";
import { absUrl } from "@/lib/seo";
import { orNull } from "@/lib/server-api";
import type { MetadataRoute } from "next";
import { connection } from "next/server";

type Item = MetadataRoute.Sitemap[number];
const at = (path: string, lastModified?: string | null): Item => ({ url: absUrl(path), ...(lastModified ? { lastModified } : {}) });

/** Trang cố định có nội dung ngay trong HTML. Trang cá nhân và trang còn trống không khai ở đây. */
const PAGES = ["/", "/pricing", "/about", "/placement-test", "/sources", "/terms", "/privacy", "/operating", "/luyen-thi"];

/** Đọc lần lượt từng nhóm nhỏ để không dồn việc cho API. */
async function readyTopics() {
  const list = await getTopics();
  const out: Item[] = [];
  for (let i = 0; i < list.length; i += 10) {
    const full = await Promise.all(list.slice(i, i + 10).map((t) => orNull(getTopic(t.slug))));
    full.forEach((t) => t && topicReady(t) && out.push(at(`/ngu-phap/${t.slug}`, t.updatedAt)));
  }
  return out;
}

/** Chỉ khai đúng những trang cho phép đưa lên Google. API lỗi thì vẫn trả các trang cố định. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Dựng lúc có người gọi, không đóng băng theo lúc build
  await connection();
  const [words, topics, decks, courses] = await Promise.all([orNull(getWords()), orNull(readyTopics()), orNull(getDecks()), orNull(getCourses())]);
  const readyDecks = (decks?.data ?? []).filter(deckReady);
  const readyCourses = (courses?.data ?? []).filter(courseReady);
  return [
    ...PAGES.map((p) => at(p)),
    ...Object.entries(EXAM_GUIDES).map(([slug, g]) => at(`/luyen-thi/${slug}`, g.checked)),
    ...((words?.length ?? 0) >= 20 ? [at("/tu-vung")] : []),
    ...(words ?? []).map((w) => at(`/tu-vung/${w.slug}`, w.updatedAt)),
    ...(topics?.length ? [at("/ngu-phap"), ...topics] : []),
    ...(readyDecks.length ? [at("/vocabulary"), ...readyDecks.map((d) => at(`/vocabulary/${d.slug}`, d.updatedAt))] : []),
    ...(readyCourses.length ? [at("/courses"), ...readyCourses.map((c) => at(`/courses/${c.slug}`, c.updatedAt))] : []),
  ];
}

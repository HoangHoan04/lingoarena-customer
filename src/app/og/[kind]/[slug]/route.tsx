import { OG_STATIC } from "@/lib/og-static";
import { EXAM_GUIDES } from "@/lib/exam-guide";
import { examOf } from "@/lib/exams";
import { getCourse, deckReady, getDeck, getTopic, getWordPage } from "@/lib/public-data";
import { clip } from "@/lib/seo";
import { cap, ipaOf } from "@/lib/word-text";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

type Card = { over: string; title: string; sub: string; /** Phiên âm, dùng phông có đủ ký hiệu IPA. */ ipa?: string };

const dir = join(process.cwd(), "src/assets/og");
let fonts: Promise<Buffer[]> | undefined;
const loadFonts = () => (fonts ??= Promise.all(["BeVietnamPro-ExtraBold.ttf", "BeVietnamPro-Medium.ttf", "NotoSans-ipa.woff"].map((f) => readFile(join(dir, f)))));

async function cardOf(kind: string, slug: string): Promise<Card | null> {
  if (kind === "trang") return OG_STATIC[slug] ?? null;
  if (kind === "thi") return EXAM_GUIDES[slug] ? { over: "Luyện thi", title: examOf(slug)!.name, sub: "Cấu trúc đề, cách tính điểm và chỗ người Việt hay mất điểm" } : null;
  if (kind === "tu") {
    const w = (await getWordPage(slug))?.entries[0];
    return w ? { over: "Từ vựng tiếng Anh", title: cap(w.headword), sub: clip(w.meaningVi, 90), ipa: ipaOf(w) } : null;
  }
  if (kind === "ngu-phap") {
    const t = await getTopic(slug);
    return t && { over: "Ngữ pháp", title: clip(t.title, 60), sub: "Công thức, cách dùng, lỗi hay mắc và bài tập" };
  }
  if (kind === "bo-the") {
    const d = await getDeck(slug);
    // Bộ thẻ cá nhân không vẽ tên lên ảnh công khai
    return d && deckReady(d) ? { over: "Bộ thẻ từ vựng", title: clip(d.title, 60), sub: `${d.itemCount} từ có phiên âm và nghĩa tiếng Việt` } : null;
  }
  if (kind === "khoa-hoc") {
    const c = await getCourse(slug);
    return c && { over: "Khóa học video", title: clip(c.title, 60), sub: clip(c.shortDescription || "Bài giảng giải thích bằng tiếng Việt", 90) };
  }
  return null;
}

/** Ảnh 1200x630 hiện khi gửi link qua Zalo, Facebook. Chỉ vẽ nội dung có thật trong hệ thống, không nhận chữ tùy ý. */
export async function GET(_req: Request, { params }: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug } = await params;
  const c = await cardOf(kind, slug);
  if (!c) return new Response("Không có ảnh này", { status: 404 });
  const [bold, medium, ipa] = await loadFonts();
  const long = c.title.length;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: "#16213f", color: "#fff", fontFamily: "BVP, IPA" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <svg width="60" height="60" viewBox="0 0 32 32" fill="none">
              <path d="M7 4v14a8 8 0 0 0 8 8h5" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
              <circle cx="25" cy="26" r="4.5" fill="#ffb71b" />
            </svg>
            <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>LingoArena</div>
          </div>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 500, color: "#b9c4e4" }}>{c.over}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: long < 16 ? 124 : long < 34 ? 84 : 68, fontWeight: 800, lineHeight: 1.12 }}>{c.title}</div>
          {c.ipa && <div style={{ display: "flex", fontSize: 44, fontWeight: 500, color: "#ffb71b" }}>{c.ipa}</div>}
          <div style={{ display: "flex", fontSize: 38, fontWeight: 500, lineHeight: 1.4, color: "#DCE3F5" }}>{c.sub}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", flexGrow: i < 3 ? 1 : 0 }}>
              <div style={{ width: 26, height: 26, borderRadius: 13, background: i < 3 ? "#ffb71b" : "#16213f", border: "6px solid #ffb71b" }} />
              {i < 3 && <div style={{ height: 8, flexGrow: 1, background: "#ffb71b" }} />}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "BVP", data: bold, weight: 800, style: "normal" },
        { name: "BVP", data: medium, weight: 500, style: "normal" },
        { name: "IPA", data: ipa, weight: 500, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
    },
  );
}

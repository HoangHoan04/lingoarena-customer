import { readFile } from "node:fs/promises";
import { join } from "node:path";

const DIR = join(process.cwd(), "node_modules", "hanzi-writer-data");

/** Nét chữ Hán (hanzi-writer-data, từ dự án Make Me a Hanzi). */
export async function GET(_req: Request, { params }: { params: Promise<{ char: string }> }) {
  const char = decodeURIComponent((await params).char);
  if (!/^[\u2e80-\u2fdf\u3400-\u9fff\uf900-\ufaff]$/.test(char)) return new Response("Not found", { status: 404 });
  try {
    const json = await readFile(join(DIR, `${char}.json`), "utf8");
    return new Response(json, {
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

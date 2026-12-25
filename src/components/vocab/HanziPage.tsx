"use client";

import { StrokeCanvas, type StrokeHandle } from "@/components/hanzi/StrokeCanvas";
import { Btn, Card, Empty, ErrorState, Field, H2, Hanzi, KV, Modal, SkeletonList } from "@/components/kit";
import { PageHead } from "@/components/shell";
import { useDebounced } from "@/hooks/useDebounced";
import { Link, useRouter } from "@/i18n/routing";
import { matchStrokes, type Pt } from "@/lib/hanziMatch";
import { hasHan } from "@/lib/lang";
import { speak } from "@/lib/speech";
import { dictApi } from "@/services/v2";
import { useQuery } from "@tanstack/react-query";
import { Eraser, PenLine, Pencil, Play, Search, SearchX, Undo2, Volume2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";

/** Ô vẽ tay: nhận dạng ngay trên máy, không gửi hình đi đâu. */
function DrawPad({ onPick }: { onPick: (c: string) => void }) {
  const [strokes, setStrokes] = useState<Pt[][]>([]);
  const [hits, setHits] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const cur = useRef<Pt[] | null>(null);
  const [live, setLive] = useState<Pt[]>([]);
  const update = (s: Pt[][]) => {
    setStrokes(s);
    if (!s.length) return setHits([]);
    matchStrokes(s)
      .then((h) => {
        setHits(h);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  };
  const at = (e: React.PointerEvent<SVGSVGElement>): Pt => {
    const b = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * 300, ((e.clientY - b.top) / b.height) * 300];
  };
  const end = () => {
    if (cur.current && cur.current.length > 1) update([...strokes, cur.current]);
    cur.current = null;
    setLive([]);
  };
  return (
    <>
      <svg
        viewBox="0 0 300 300"
        role="img"
        aria-label="Ô vẽ chữ Hán"
        className="w-full aspect-square rounded-[20px] bg-ground border-2 border-line touch-none cursor-crosshair text-plum"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          cur.current = [at(e)];
        }}
        onPointerMove={(e) => {
          if (!cur.current) return;
          cur.current.push(at(e));
          setLive([...cur.current]);
        }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <path d="M150 0V300M0 150H300" stroke="var(--line)" strokeDasharray="6 6" fill="none" />
        {[...strokes, live].map((s, i) => (
          <polyline key={i} points={s.map((p) => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
      <div className="flex items-center flex-wrap gap-2 min-h-13.5" aria-live="polite">
        {hits.length ? (
          hits.map((c) => (
            <button key={c} type="button" lang="zh-Hans" onClick={() => onPick(c)} className="flex items-center justify-center size-13 flex-none rounded-[14px] border-2 border-line bg-surface text-ink font-hanzi text-[28px] hover:border-plum">
              {c}
            </button>
          ))
        ) : (
          <span className="text-[15px] text-ink-2">{failed ? "Chưa tải được dữ liệu nhận dạng, thử lại nhé." : "Viết đúng thứ tự nét thì tìm chính xác hơn."}</span>
        )}
      </div>
      <div className="flex items-center gap-2.5">
        <Btn kind="sec" icon={Undo2} className="flex-1" disabled={!strokes.length} onClick={() => update(strokes.slice(0, -1))}>
          Bỏ nét cuối
        </Btn>
        <Btn kind="sec" icon={Eraser} className="flex-1" disabled={!strokes.length} onClick={() => update([])}>
          Xóa hết
        </Btn>
      </div>
    </>
  );
}

function Char({ char }: { char: string }) {
  const q = useQuery({ queryKey: ["hanzi", char], queryFn: () => dictApi.hanzi(char), retry: false });
  const pad = useRef<StrokeHandle>(null);
  const [mode, setMode] = useState<"show" | "quiz">("show");
  const [msg, setMsg] = useState("");
  const d = q.data;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <Card className="flex flex-col gap-4.5">
        <div className="w-full max-w-[340px] mx-auto">
          <StrokeCanvas key={char + mode} ref={pad} char={char} mode={mode} onComplete={(m) => setMsg(m ? `Xong, lệch ${m} nét. Viết lại lần nữa cho quen tay.` : "Viết đúng cả chữ.")} />
        </div>
        {msg && (
          <p role="status" className="text-center text-[15px] font-semibold text-ok">
            {msg}
          </p>
        )}
        <div className="flex items-center flex-wrap justify-center gap-2.5">
          <Btn
            kind="plum"
            icon={Play}
            onClick={() => {
              setMsg("");
              if (mode === "show") pad.current?.animate();
              else setMode("show");
            }}
          >
            Xem thứ tự nét
          </Btn>
          <Btn
            kind="sec"
            icon={PenLine}
            onClick={() => {
              setMsg("");
              if (mode === "quiz") pad.current?.quiz();
              else setMode("quiz");
            }}
          >
            Tập viết
          </Btn>
        </div>
      </Card>
      {q.isPending ? (
        <SkeletonList rows={3} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} title={`Chưa có thông tin chữ ${char}`} />
      ) : (
        d && (
          <div className="flex flex-col gap-4 min-w-0">
            <Card>
              <div className="flex items-center items-start gap-4.5">
                <button type="button" aria-label={`Nghe ${d.char}`} onClick={() => speak(d.char, "zh-Hans")} className="flex flex-col items-center gap-2 bg-transparent p-0 text-ink">
                  <Hanzi text={d.char} pinyin={d.pinyin} size={64} />
                  <Volume2 size={20} className="text-plum" aria-hidden />
                </button>
                <div className="min-w-0 flex-1 min-w-0">
                  <KV
                    rows={[
                      ["Nghĩa", d.meaningVi],
                      ...(d.hanViet ? [["Hán Việt", d.hanViet] as [string, string]] : []),
                      ...(d.radical ? [["Bộ thủ", <span key="r" lang="zh-Hans" className="font-hanzi">{d.radical}</span>] as [string, React.ReactNode]] : []),
                      ...(d.strokeCount ? [["Số nét", d.strokeCount] as [string, number]] : []),
                      ...(d.level ? [["Cấp độ", d.level] as [string, string]] : []),
                    ]}
                  />
                </div>
              </div>
            </Card>
            {d.words.length > 0 && (
              <Card className="flex flex-col gap-2">
                <H2>Từ có chữ này</H2>
                {d.words.map((w) => (
                  <Link key={w.id} href={`/vocabulary/words/${w.id}`} className="flex items-center justify-between gap-3 py-2.5 border-b border-line-2 last:border-b-0 no-underline text-ink">
                    <Hanzi text={w.text} pinyin={w.reading} size={26} />
                    <span className="text-base text-ink-2 text-right">{w.meaningVi}</span>
                  </Link>
                ))}
              </Card>
            )}
            {d.confusables.length > 0 && (
              <Card className="flex flex-col gap-2">
                <H2>Dễ nhầm với</H2>
                <div className="flex items-center flex-wrap gap-5">
                  {d.confusables.map((c) => (
                    <Link key={c.char} href={`/chinese/hanzi?char=${encodeURIComponent(c.char)}`} className="no-underline text-ink">
                      <Hanzi text={c.char} pinyin={`${c.pinyin}, ${c.hanViet || c.meaningVi}`} size={34} />
                    </Link>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )
      )}
    </div>
  );
}

export function HanziView() {
  const router = useRouter();
  const char = useSearchParams().get("char");
  const [kw, setKw] = useState("");
  const [draw, setDraw] = useState(false);
  const q = useDebounced(kw.trim(), 300);
  const open = (c: string) => {
    setKw("");
    setDraw(false);
    router.push(`/chinese/hanzi?char=${encodeURIComponent(c)}`);
  };
  const one = hasHan(q) && [...q].length === 1;
  const res = useQuery({ queryKey: ["hanzi-search", q], queryFn: () => dictApi.hanziSearch(q), enabled: !!q });
  return (
    <>
      <PageHead back="/practice" title="Chữ Hán" desc="Tra theo chữ, pinyin, âm Hán Việt hoặc vẽ tay." />
      <form
        className="flex flex-col sm:flex sm:flex-row sm:items-center gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (one) open(q);
          else if (res.data?.[0]) open(res.data[0].char);
        }}
      >
        <Field label="Tra chữ" hideLabel icon={Search} placeholder="学, xué hoặc học" value={kw} onChange={(e) => setKw(e.target.value)} className="h-14" wrapClassName="sm:flex-1" />
        <Btn kind="sec" size={56} icon={Pencil} onClick={() => setDraw(true)}>
          Vẽ chữ
        </Btn>
      </form>
      {q ? (
        res.isPending ? (
          <SkeletonList rows={2} />
        ) : res.isError ? (
          <ErrorState error={res.error} onRetry={() => res.refetch()} />
        ) : !res.data.length ? (
          <Empty icon={SearchX} tone="plum" title="Không tìm thấy chữ nào" action={one && <Btn kind="plum" onClick={() => open(q)}>Xem nét chữ {q}</Btn>} />
        ) : (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(150px,100%),1fr))] gap-3">
            {res.data.map((h) => (
              <button key={h.char} type="button" onClick={() => open(h.char)} className="flex flex-col items-center gap-1.5 p-4 rounded-[18px] bg-surface border border-line-2 text-ink hover:border-plum">
                <Hanzi text={h.char} pinyin={h.pinyin} size={40} />
                <span className="text-sm text-ink-2 text-center">{[h.hanViet, h.meaningVi].filter(Boolean).join(": ")}</span>
              </button>
            ))}
          </div>
        )
      ) : (
        <Char char={char && hasHan(char) ? [...char][0] : "学"} />
      )}
      <Modal open={draw} onClose={() => setDraw(false)} title="Vẽ chữ cần tra" sheet>
        {draw && <DrawPad onPick={open} />}
      </Modal>
    </>
  );
}

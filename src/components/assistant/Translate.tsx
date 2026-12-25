"use client";

import { Area, Btn, Card, IconBtn, Modal, P, Select, errorMessage } from "@/components/kit";
import { PageHead } from "@/components/shell/PageHead";
import { useDebounced } from "@/hooks/useDebounced";
import { hasHan } from "@/lib/lang";
import { stopSpeaking } from "@/lib/speech";
import { translateService } from "@/services/translate.service";
import { useToastStore } from "@/stores/useToastStore";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, BookmarkPlus, Copy, History, Trash2, Volume2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SavePhrase, type Phrase } from "./SavePhrase";
import { useTranslateDialog } from "./store";

const LANGS: [string, string, string][] = [
  ["vi", "Tiếng Việt", "vi-VN"],
  ["en", "Tiếng Anh", "en-US"],
  ["zh", "Tiếng Trung giản thể", "zh-CN"],
  ["zh-TW", "Tiếng Trung phồn thể", "zh-TW"],
  ["ja", "Tiếng Nhật", "ja-JP"],
  ["ko", "Tiếng Hàn", "ko-KR"],
  ["fr", "Tiếng Pháp", "fr-FR"],
  ["de", "Tiếng Đức", "de-DE"],
  ["es", "Tiếng Tây Ban Nha", "es-ES"],
  ["ru", "Tiếng Nga", "ru-RU"],
  ["th", "Tiếng Thái", "th-TH"],
];
const NAME = Object.fromEntries(LANGS.map(([c, n]) => [c, n]));
const KEY = "la-translate";
type Past = { from: string; to: string; text: string; out: string; at: number };
const readPast = (): Past[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]") as Past[];
  } catch {
    return [];
  }
};

function say(text: string, code: string) {
  stopSpeaking();
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANGS.find(([c]) => c === code)?.[2] ?? "en-US";
  window.speechSynthesis.speak(u);
}

export function Translator({ initial = "" }: { initial?: string }) {
  const toast = useToastStore((s) => s.addToast);
  const [from, setFrom] = useState("auto");
  const [to, setTo] = useState(() => (/[ăâđêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i.test(initial) ? "en" : "vi"));
  const [text, setText] = useState(initial);
  const [past, setPast] = useState<Past[]>(readPast);
  const [showPast, setShowPast] = useState(false);
  const [phrase, setPhrase] = useState<Phrase | null>(null);
  const term = useDebounced(text.trim(), 600);
  const q = useQuery({
    queryKey: ["translate", from, to, term],
    queryFn: ({ signal }) => translateService.translate({ text: term, sourceLang: from, targetLang: to }, { signal }),
    enabled: term.length > 0 && from !== to,
    staleTime: Infinity,
    retry: false,
  });
  const out = term ? (q.data?.translatedText ?? "") : "";
  const src = from === "auto" ? (q.data?.detectedSourceLang ?? (hasHan(term) ? "zh" : "en")) : from;
  useEffect(() => {
    if (!out || !term) return;
    const next = [{ from: src, to, text: term, out, at: Date.now() }, ...readPast().filter((x) => !(x.text === term && x.to === to))].slice(0, 30);
    localStorage.setItem(KEY, JSON.stringify(next));
  }, [out, term, to, src]);
  const swap = () => {
    const back = NAME[src] ? src : "en";
    setFrom(to);
    setTo(back === to ? "en" : back);
    if (out) setText(out);
  };
  const d = q.data?.dictionary;
  return (
    <>
      <div className="flex items-center flex-wrap gap-2.5">
        <Select label="Từ tiếng" hideLabel value={from} onChange={(e) => setFrom(e.target.value)} wrapClassName="flex-[1_1_120px]" options={[{ value: "auto", label: "Tự nhận ra" }, ...LANGS.map(([value, label]) => ({ value, label }))]} />
        <IconBtn icon={ArrowLeftRight} label="Đổi chiều" size={44} onClick={swap} className="bg-line-2" />
        <Select label="Sang tiếng" hideLabel value={to} onChange={(e) => setTo(e.target.value)} wrapClassName="flex-[1_1_120px]" options={LANGS.map(([value, label]) => ({ value, label }))} />
      </div>
      <div className="grid sm:grid-cols-2 gap-4 items-stretch">
        <Area label="Văn bản" maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} className="min-h-42.5 text-[17px] sm:text-[17px]" placeholder="Gõ hoặc dán câu cần dịch" autoFocus hint={text.length > 4000 ? `${text.length} trên 5000 ký tự` : from === "auto" && out && NAME[src] ? `Nhận ra: ${NAME[src]}` : undefined} />
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Bản dịch</span>
          <div className="flex flex-col justify-between min-w-0 flex-1 p-3.5 rounded-[12px] bg-ground min-h-42.5" aria-live="polite" aria-busy={q.isFetching}>
            {from === to ? (
              <P>Chọn hai ngôn ngữ khác nhau.</P>
            ) : q.isError && term ? (
              <P>{errorMessage(q.error, "Chưa dịch được. Bạn thử lại nhé.")}</P>
            ) : (
              <p className={`text-[17px] leading-[1.6] whitespace-pre-line break-words ${q.isFetching ? "opacity-50" : ""} ${out ? "" : "text-ink-3"}`}>
                {out || (q.isFetching ? "Đang dịch" : "Bản dịch hiện ở đây")}
              </p>
            )}
            {out && (
              <div className="flex items-center pt-2 -ml-2.5">
                <IconBtn icon={Volume2} label="Nghe bản dịch" onClick={() => say(out, to)} />
                <IconBtn icon={Copy} label="Sao chép" onClick={() => void navigator.clipboard.writeText(out).then(() => toast("Đã chép bản dịch.", "success"))} />
                <IconBtn
                  icon={BookmarkPlus}
                  label="Lưu cụm từ"
                  onClick={() => setPhrase(to === "vi" ? { text: term.slice(0, 120), meaningVi: out.slice(0, 255) } : { text: out.slice(0, 120), meaningVi: term.slice(0, 255) })}
                />
              </div>
            )}
          </div>
        </div>
      </div>
      {d && (!!d.alternateTranslations?.length || !!d.examples?.length) && (
        <div className="flex flex-col gap-2 p-4 rounded-[16px] bg-gold-soft">
          <b className="text-[15px]">
            {d.headword}
            {d.ipa && <span className="font-normal text-ink-2"> {d.ipa}</span>}
          </b>
          {!!d.alternateTranslations?.length && <span className="text-[15px] leading-[1.55]">Cách dịch khác: {d.alternateTranslations.slice(0, 6).map((x) => x.translation).join(", ")}</span>}
          {d.examples?.slice(0, 2).map((x) => (
            <span key={x.source} className="text-[15px] leading-[1.55]">
              {x.source}
              <span className="text-ink-2"> {x.target}</span>
            </span>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Btn
          kind="txt"
          size={44}
          icon={History}
          className="self-start"
          aria-expanded={showPast}
          onClick={() => {
            setPast(readPast());
            setShowPast(!showPast);
          }}
        >
          Đã dịch gần đây
        </Btn>
        {showPast &&
          (past.length ? (
            <div className="flex flex-col">
              {past.slice(0, 10).map((x) => (
                <button
                  key={x.at}
                  type="button"
                  onClick={() => {
                    setFrom(NAME[x.from] ? x.from : "auto");
                    setTo(x.to);
                    setText(x.text);
                  }}
                  className="flex flex-col gap-0.5 py-2.5 px-2.5 text-left rounded-[12px] hover:bg-ground text-ink"
                >
                  <span className="text-[15px] font-semibold line-clamp-1">{x.text}</span>
                  <span className="text-sm text-ink-2 line-clamp-1">{x.out}</span>
                </button>
              ))}
              <Btn
                kind="txt"
                size={44}
                icon={Trash2}
                className="text-bad self-start"
                onClick={() => {
                  localStorage.removeItem(KEY);
                  setPast([]);
                }}
              >
                Xóa lịch sử dịch
              </Btn>
            </div>
          ) : (
            <P>Chưa có câu nào. Lịch sử chỉ lưu trên máy này.</P>
          ))}
      </div>
      <SavePhrase phrase={phrase} onClose={() => setPhrase(null)} />
    </>
  );
}

export function TranslateDialog() {
  const { open, text, hide } = useTranslateDialog();
  return (
    <Modal open={open} onClose={hide} title="Dịch" width={760}>
      <Translator initial={text} />
    </Modal>
  );
}

export function TranslatePage() {
  const q = useSearchParams().get("q") ?? "";
  return (
    <div className="flex flex-col gap-5 w-full mx-auto max-w-215">
      <PageHead title="Dịch" desc="Dịch câu và đoạn văn, tối đa 5000 ký tự mỗi lần." />
      <Card className="flex flex-col gap-4.5">
        <Translator key={q} initial={q} />
      </Card>
    </div>
  );
}

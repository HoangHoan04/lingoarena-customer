"use client";

import { Field, Mixed, Select, Area } from "@/components/kit";
import { cn } from "@/lib/utils";
import type { GradeResult, PracticeAnswer, PublicQuestion } from "@/types/question";
import { Check, X } from "lucide-react";

type Item = { key: string; content: string };
const toItems = (raw: unknown): Item[] => {
  if (Array.isArray(raw))
    return raw.map((r, i) =>
      typeof r === "object" && r
        ? { key: String((r as Record<string, unknown>).key ?? (r as Record<string, unknown>).id ?? i + 1), content: String((r as Record<string, unknown>).content ?? (r as Record<string, unknown>).text ?? (r as Record<string, unknown>).label ?? "") }
        : { key: String(r), content: String(r) },
    );
  if (raw && typeof raw === "object") return Object.entries(raw).map(([key, v]) => ({ key, content: String(v) }));
  return [];
};
export function matchingSides(q: PublicQuestion) {
  const j = (q.contentJson || {}) as Record<string, unknown>;
  let left = toItems(j.left || j.leftItems || j.prompts);
  let right = toItems(j.right || j.rightItems || j.choices);
  const opts = q.options || [];
  if (!left.length && opts.length) left = opts.filter((o) => /^\d+$/.test(o.optionKey)).map((o) => ({ key: o.optionKey, content: o.content }));
  if (!right.length && opts.length) right = opts.filter((o) => !/^\d+$/.test(o.optionKey)).map((o) => ({ key: o.optionKey, content: o.content }));
  return { left, right };
}

export const typeOf = (q: PublicQuestion & { typeCode?: string }) => (q.typeCode || q.questionType?.code || (q.options?.length ? "SINGLE_CHOICE" : "FILL_BLANK")).toUpperCase();
const TF: Item[] = [
  { key: "TRUE", content: "True" },
  { key: "FALSE", content: "False" },
  { key: "NOT_GIVEN", content: "Not Given" },
];
const blanksOf = (q: PublicQuestion) => {
  const n = Number((q.contentJson as { blankCount?: number })?.blankCount) || (q.prompt.match(/_{3,}/g) || []).length;
  return Math.max(1, n);
};

export const isAnswered = (q: PublicQuestion, a?: PracticeAnswer | null) => {
  if (!a) return false;
  switch (typeOf(q)) {
    case "MULTI_CHOICE":
      return !!a.optionKeys?.length;
    case "MATCHING":
      return !!a.pairs && Object.values(a.pairs).some(Boolean);
    case "FILL_BLANK":
      return !!(a.blanks?.some((b) => b?.trim()) || a.value?.trim());
    case "ESSAY":
      return !!a.text?.trim();
    default:
      return !!(a.optionKey || a.value || (a as { hasAudio?: boolean }).hasAudio || a.text);
  }
};

/** Viết một đáp án (của người học hoặc đáp án đúng) thành câu chữ để đọc lại. */
export function answerText(q: PublicQuestion, a?: PracticeAnswer | Record<string, unknown> | null): string {
  if (!a) return "";
  const x = a as PracticeAnswer;
  const opt = (k?: string) => q.options?.find((o) => o.optionKey === k)?.content || TF.find((t) => t.key === k)?.content || k || "";
  if (x.pairs) {
    const { left, right } = matchingSides(q);
    return Object.entries(x.pairs)
      .map(([l, r]) => `${left.find((i) => i.key === l)?.content || l}: ${right.find((i) => i.key === r)?.content || r}`)
      .join("; ");
  }
  if (x.optionKeys) return x.optionKeys.map(opt).join(", ");
  if (x.blanks) return x.blanks.join(", ");
  return opt(x.optionKey || x.value) || x.text || "";
}

/** Ô trả lời cho mọi dạng câu trong ngân hàng đề. `result` có thì hiện đúng, sai. */
export function AnswerInput({
  question: q,
  value,
  onChange,
  result,
  disabled,
  compact,
}: {
  question: PublicQuestion & { typeCode?: string };
  value?: PracticeAnswer | null;
  onChange: (a: PracticeAnswer) => void;
  result?: GradeResult | null;
  disabled?: boolean;
  compact?: boolean;
}) {
  const type = typeOf(q);
  const locked = !!result || disabled;

  if (type === "MATCHING") {
    const { left, right } = matchingSides(q);
    return (
      <div className="flex flex-col gap-3">
        <ul className="m-0 p-0 list-none flex flex-col gap-1.5 p-3.5 rounded-[14px] bg-ground text-[15px] leading-[1.5]">
          {right.map((r) => (
            <li key={r.key}>
              <b>{r.key}</b> <Mixed>{r.content === r.key ? "" : r.content}</Mixed>
            </li>
          ))}
        </ul>
        {left.map((l) => {
          const want = (result?.correctAnswerJson as { pairs?: Record<string, string> })?.pairs?.[l.key];
          return (
            <Select
              key={l.key}
              label={`${l.key}. ${l.content}`}
              value={value?.pairs?.[l.key] ?? ""}
              disabled={locked}
              error={result && want && want !== value?.pairs?.[l.key] ? `Đáp án: ${want}` : undefined}
              placeholder="Chọn"
              options={right.map((r) => ({ value: r.key, label: r.key === r.content ? r.key : `${r.key}. ${r.content}` }))}
              onChange={(e) => onChange({ pairs: { ...value?.pairs, [l.key]: e.target.value } })}
            />
          );
        })}
      </div>
    );
  }

  if (type === "ESSAY")
    return <Area label="Bài viết của bạn" hideLabel rows={10} value={value?.text ?? ""} readOnly={locked} onChange={(e) => onChange({ text: e.target.value })} placeholder="Viết câu trả lời của bạn" className="min-h-72 text-lg" />;

  if (type === "FILL_BLANK" || (type !== "TRUE_FALSE_NG" && !q.options?.length)) {
    const n = blanksOf(q);
    const want = (result?.correctAnswerJson ?? {}) as PracticeAnswer;
    return (
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: n }, (_, i) => {
          const right = want.blanks?.[i] ?? (i === 0 ? want.value || want.text : undefined);
          return (
            <Field
              key={i}
              label={n > 1 ? `Chỗ trống ${i + 1}` : "Câu trả lời"}
              hideLabel={n === 1}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={n === 1 ? "Gõ câu trả lời" : undefined}
              value={value?.blanks?.[i] ?? ""}
              readOnly={locked}
              error={result && !result.isCorrect && right ? `Đáp án: ${right}` : undefined}
              hint={result?.isCorrect ? "Đúng rồi" : undefined}
              onChange={(e) => {
                const blanks = Array.from({ length: n }, (_, k) => value?.blanks?.[k] ?? "");
                blanks[i] = e.target.value;
                onChange({ blanks, value: blanks[0] });
              }}
            />
          );
        })}
      </div>
    );
  }

  const multi = type === "MULTI_CHOICE";
  const tf = type === "TRUE_FALSE_NG";
  const items: Item[] = q.options?.length ? [...q.options].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).map((o) => ({ key: o.optionKey, content: o.content })) : TF;
  const on = (k: string) => (multi ? !!value?.optionKeys?.includes(k) : (value?.optionKey || value?.value) === k);
  const right = (k: string) => {
    const c = (result?.correctAnswerJson ?? {}) as PracticeAnswer;
    return result ? !!(result.options?.find((o) => o.optionKey === k)?.isCorrect || c.optionKey === k || c.optionKeys?.includes(k) || (tf && c.value?.toUpperCase() === k.toUpperCase())) : false;
  };
  return (
    <div role={multi ? "group" : "radiogroup"} aria-label="Các đáp án" className={cn("flex flex-col", compact ? "gap-2" : "gap-2.5")}>
      {multi && <p className="text-sm text-ink-2">Chọn mọi đáp án đúng.</p>}
      {items.map((o, i) => {
        const sel = on(o.key);
        const ok = right(o.key);
        return (
          <button
            key={o.key}
            type="button"
            role={multi ? "checkbox" : "radio"}
            aria-checked={sel}
            disabled={locked}
            onClick={() => {
              if (multi) onChange({ optionKeys: sel ? (value?.optionKeys ?? []).filter((k) => k !== o.key) : [...(value?.optionKeys ?? []), o.key] });
              else onChange(tf ? { value: o.key, optionKey: o.key } : { optionKey: o.key });
            }}
            className={cn(
              "flex items-center gap-3 px-4 py-2.5 rounded-[14px] text-base leading-[1.45] font-medium text-left text-ink",
              compact ? "min-h-12" : "min-h-13.5",
              ok ? "bg-ok-soft border-2 border-ok" : result && sel ? "bg-bad-soft border-2 border-bad" : sel ? "bg-surface border-2 border-brand" : "bg-surface border-2 border-line hover:border-ink-3",
            )}
          >
            <span className={cn("flex items-center justify-center size-7 flex-none rounded-[8px] text-sm font-bold", sel && !result ? "bg-brand text-on-brand" : "bg-line-2 text-ink-2")}>{/^[A-Z]$/i.test(o.key) ? o.key.toUpperCase() : "ABCDEFGHIJ"[i]}</span>
            <span className="min-w-0 flex-1 min-w-0">
              <Mixed>{o.content}</Mixed>
            </span>
            {ok && <Check size={20} className="text-ok" aria-label="Đáp án đúng" />}
            {result && sel && !ok && <X size={20} className="text-bad" aria-label="Bạn chọn, chưa đúng" />}
          </button>
        );
      })}
    </div>
  );
}

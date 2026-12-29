"use client";

import { Buddy } from "@/components/cast/Buddy";
import { Track } from "@/components/cast/Scenery";
import { Bar, Btn, Card, IconBtn, ListRow, Mixed, Modal, ModalActions, P, RouteLine, Segmented } from "@/components/kit";
import { Link, useRouter } from "@/i18n/routing";
import { LESSON_META, hasHan, type CourseTone } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { useSettings } from "@/hooks/useLearn";
import { useToastStore } from "@/stores/useToastStore";
import type { LearnHome, LearnPath, PathLesson, PathSection, PathUnit, PinyinMode } from "@/types/v2";
import {
  BookOpenText,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Lightbulb,
  Lock,
  Swords,
} from "lucide-react";
import { useState } from "react";

export type UnitPos = { section: PathSection; unit: PathUnit; index: number };

export function flatUnits(path: LearnPath): UnitPos[] {
  return path.sections.flatMap((section) => section.units.map((unit, index) => ({ section, unit, index })));
}

export function currentIndex(units: UnitPos[]) {
  const i = units.findIndex((u) => u.unit.status === "ACTIVE");
  if (i >= 0) return i;
  const locked = units.findIndex((u) => u.unit.status === "LOCKED");
  return locked > 0 ? locked - 1 : Math.max(0, units.length - 1);
}

export function UnitHead({
  pos,
  tone,
  prev,
  next,
  onMove,
}: {
  pos: UnitPos;
  tone: CourseTone;
  prev?: boolean;
  next?: boolean;
  onMove: (step: number) => void;
}) {
  const { section, unit } = pos;
  const total = unit.lessons.length;
  const done = unit.lessons.filter((l) => l.status === "COMPLETED").length;
  const stop = Math.min(done, Math.max(0, total - 1));
  return (
    <section className={cn("flex flex-col overflow-hidden rounded-[24px] text-on-brand", tone === "plum" ? "bg-plum" : "bg-brand")}>
      <div className="flex items-center flex-wrap gap-4 items-start justify-between p-5 sm:p-6">
        <div className="flex flex-col gap-1.5 min-w-0 flex-1 min-w-55">
          <span className="text-sm font-semibold opacity-85">
            {/^[ABC]\d/.test(section.levelCode) ? `Phần ${section.levelCode}` : section.title}, đơn vị {pos.index + 1} trên{" "}
            {section.unitCount || section.units.length}
          </span>
          <h1 className="font-heading tracking-[-0.01em] text-balance text-[26px] sm:text-3xl font-extrabold leading-[1.15]">
            <Mixed>{unit.title}</Mixed>
          </h1>
          {unit.canDo && <p className="text-[15px] leading-[1.5]">{unit.canDo}</p>}
        </div>
        <div className="flex items-center gap-1.5">
          {unit.hasTips && (
            <Link
              href={`/learn/units/${unit.id}/tips`}
              className="flex items-center gap-2 h-11 px-4 rounded-[12px] no-underline font-semibold text-[15px] border-2 border-current text-on-brand hover:bg-white/10"
            >
              <Lightbulb size={18} aria-hidden />
              Mẹo
            </Link>
          )}
          {prev && (
            <IconBtn icon={ChevronLeft} label="Đơn vị trước" onClick={() => onMove(-1)} className="text-on-brand hover:bg-white/15" />
          )}
          {next && (
            <IconBtn icon={ChevronRight} label="Đơn vị sau" onClick={() => onMove(1)} className="text-on-brand hover:bg-white/15" />
          )}
        </div>
      </div>
      {/* Mỗi phần một cảnh, tàu chạy tới ga của bài đang học */}
      <Track key={unit.id} scene={section.order} at={total > 1 ? (stop / (total - 1)) * 62 : 0} stops={Math.min(total, 12)} lit={done} body={tone === "plum" ? "#8C2F5E" : undefined} height={116}>
        <Buddy who="nghe" mood={unit.status === "COMPLETED" ? "mung" : "chao"} size={76} className="absolute right-3 sm:right-6 bottom-3.5" />
      </Track>
    </section>
  );
}

export function LessonRoute({
  lessons,
  unitId,
  tone,
  resume,
}: {
  lessons: PathLesson[];
  unitId: string;
  tone: CourseTone;
  resume?: LearnPath["resumeSession"];
}) {
  const toast = useToastStore((s) => s.addToast);
  const solid = tone === "plum" ? "bg-plum" : "bg-brand";
  return (
    <ol className="flex flex-col p-0 m-0 list-none sm:pl-2">
      {lessons.map((l, n) => {
        const meta = LESSON_META[l.type] ?? LESSON_META.PRACTICE;
        const Icon = l.status === "COMPLETED" ? Check : meta.icon;
        const cur = l.status === "CURRENT";
        const done = l.status === "COMPLETED";
        const href = l.type === "TEST" ? `/learn/units/${unitId}/test` : `/learn/lesson/${l.id}`;
        const left = resume?.lessonId === l.id ? resume.remaining : 0;
        const dot = cn(
          "relative flex items-center justify-center size-11 flex-none rounded-full transition",
          done ? `${solid} text-on-brand` : cur ? "bg-gold text-ink-fixed" : "bg-surface text-ink-3 border-3 border-mute",
        );
        return (
          <li key={l.id} className="flex items-center items-stretch gap-4 sm:gap-5.5">
            <div className="flex flex-col items-center w-11 flex-none">
              {l.status === "LOCKED" ? (
                <button
                  type="button"
                  aria-label={`${meta.label}: ${l.title}, chưa mở`}
                  className={dot}
                  onClick={() => toast("Học xong bài đang mở thì bài này sẽ mở. Bạn cũng có thể thi vượt tới đơn vị sau.", "info", 4500)}
                >
                  <Icon size={21} aria-hidden />
                </button>
              ) : (
                <Link href={href} aria-label={`${meta.label}: ${l.title}${done ? ", đã xong" : ""}`} className={dot}>
                  {cur && <span aria-hidden className="absolute inset-0 rounded-full bg-gold animate-station pointer-events-none" />}
                  <Icon className="relative" size={done ? 22 : 21} strokeWidth={done ? 3 : 2} aria-hidden />
                </Link>
              )}
              {n < lessons.length - 1 && <span className={cn("w-2 min-w-0 flex-1 min-h-6.5", done ? solid : "bg-mute")} />}
            </div>
            <div className={cn("min-w-0 flex-1 pb-5.5 sm:pb-6", !cur && "pt-0.5")}>
              {cur ? (
                <div className="flex flex-col gap-3 p-4 sm:p-5 rounded-[20px] bg-surface border-2 border-ink">
                  <div className="flex flex-col gap-0.75">
                    <span className="text-[13px] font-semibold text-gold-deep">{meta.label}</span>
                    <span className="font-heading tracking-[-0.01em] text-balance text-[22px] font-bold leading-[1.25]">
                      <Mixed>{l.title}</Mixed>
                    </span>
                  </div>
                  <div className="flex items-center flex-wrap gap-2.5">
                    <Btn kind={tone === "plum" ? "plum" : "pri"} href={href} className="h-11.5">
                      {left ? `Học tiếp, còn ${left} câu` : l.type === "TEST" ? "Làm bài kiểm tra" : "Học bài này"}
                    </Btn>
                    <span className="text-sm text-ink-3">
                      {l.exerciseCount} câu, khoảng {l.estimatedMinutes} phút, +{l.xpReward} XP
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13px] font-semibold text-ink-3">
                    {meta.label}
                    {done && l.bestAccuracy != null ? `, đúng ${Math.round(l.bestAccuracy)}%` : ""}
                  </span>
                  <span className={cn("text-base font-semibold leading-[1.4]", l.status === "LOCKED" && "text-ink-2")}>
                    <Mixed>{l.title}</Mixed>
                  </span>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function NextUnit({ pos, onJump }: { pos: UnitPos; onJump: (p: UnitPos) => void }) {
  return (
    <section className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5 rounded-[20px] bg-surface border border-line-2">
      <span className="flex items-center justify-center size-11 flex-none rounded-full border-3 border-mute text-ink-3 flex-none">
        <Lock size={19} aria-hidden />
      </span>
      <div className="flex flex-col gap-0.75 min-w-0 flex-1">
        <span className="text-[13px] text-ink-3 font-semibold">
          {pos.index === 0 ? `${pos.section.title}, đơn vị 1` : `Đơn vị ${pos.index + 1}`}
        </span>
        <span className="font-heading tracking-[-0.01em] text-balance text-lg sm:text-[19px] font-bold leading-[1.25]">
          <Mixed>{pos.unit.title}</Mixed>
        </span>
      </div>
      <Btn kind="sec" size={44} onClick={() => onJump(pos)}>
        Thi vượt
      </Btn>
    </section>
  );
}

export function JumpModal({ pos, onClose, tone }: { pos: UnitPos | null; onClose: () => void; tone: CourseTone }) {
  const router = useRouter();
  const [last, setLast] = useState(pos);
  if (pos && pos !== last) setLast(pos);
  const p = pos ?? last;
  const name = p && (p.index === 0 ? p.section.title : `đơn vị ${p.index + 1}`);
  return (
    <Modal open={!!pos} onClose={onClose} title={`Thi vượt tới ${name}?`} width={460}>
      <P className="text-base">Đạt từ 80% thì các đơn vị đứng trước được tính là xong và bạn vào thẳng đây học tiếp.</P>
      <div className="py-1">
        <RouteLine total={5} current={3} tone={tone} />
      </div>
      <P>Không đạt cũng không mất gì. Những chỗ sai sẽ vào lịch ôn của bạn.</P>
      <ModalActions>
        <Btn kind={tone === "plum" ? "plum" : "pri"} onClick={() => p && router.push(`/learn/units/${p.unit.id}/jump`)}>
          Bắt đầu thi
        </Btn>
        <Btn kind="sec" onClick={onClose}>
          Để sau
        </Btn>
      </ModalActions>
    </Modal>
  );
}

export function PinyinSwitch() {
  const { settings, save } = useSettings();
  return (
    <div className="flex flex-col sm:flex sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 px-1">
      <span className="text-[15px] font-semibold">Hiện pinyin</span>
      <Segmented<PinyinMode>
        label="Hiện pinyin"
        className="sm:w-90"
        value={settings.learning.pinyinMode}
        onChange={(pinyinMode) => save.mutate({ learning: { pinyinMode } })}
        items={[
          { value: "ALWAYS", label: "Luôn hiện" },
          { value: "NEW_ONLY", label: "Từ mới" },
          { value: "OFF", label: "Tắt" },
        ]}
      />
    </div>
  );
}

export function GoalDone({ home, nextHref, zh }: { home: LearnHome; nextHref?: string; zh: boolean }) {
  return (
    <>
      <section className="flex flex-col gap-3.5 p-5.5 rounded-[24px] bg-night text-on-night">
        <span className="flex items-center gap-2 text-[15px] font-semibold text-gold">
          <Check size={20} aria-hidden />
          Đạt mục tiêu {home.dailyGoal.target} XP
        </span>
        <h2 className="font-heading tracking-[-0.01em] text-balance text-[26px] sm:text-[28px] font-extrabold leading-[1.15]">Hôm nay vậy là đủ. Học tiếp nếu còn hứng.</h2>
        {nextHref && (
          <div className="flex items-center flex-wrap gap-2.5">
            <Btn kind="gold" href={nextHref}>
              Học thêm 1 bài
            </Btn>
          </div>
        )}
      </section>
      <Card className="py-2 sm:py-2">
        {home.due.count > 0 && (
          <ListRow
            icon={Layers}
            tone="violet"
            title={`Ôn ${home.due.count} thẻ còn lại`}
            desc={`Khoảng ${home.due.minutes} phút`}
            href="/review"
            right={<ChevronRight size={20} aria-hidden />}
          />
        )}
        <ListRow icon={Swords} tone="amber" title="Đấu nhanh 1 trận" desc="Có thưởng XP" href="/arena" right={<ChevronRight size={20} aria-hidden />} />
        <ListRow
          icon={BookOpenText}
          tone="ok"
          title="Đọc một truyện ngắn"
          desc={zh ? "Chọn theo số chữ bạn đã biết" : "Chọn theo số từ bạn đã biết"}
          href="/reading/graded"
          right={<ChevronRight size={20} aria-hidden />}
        />
      </Card>
    </>
  );
}

export function LearnSide({ home }: { home: LearnHome }) {
  const { dailyGoal: g, due, league } = home;
  const left = Math.max(0, g.target - g.xp);
  return (
    <>
      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Mục tiêu hôm nay</h2>
          <span className="font-bold text-[15px]">
            {g.xp}/{g.target} XP
          </span>
        </div>
        <Bar value={(g.xp / Math.max(1, g.target)) * 100} tone="gold" h={12} label="Mục tiêu hôm nay" />
        <p className="text-sm text-ink-3 leading-[1.5]">{g.met ? "Bạn đã đạt mục tiêu hôm nay." : `Còn ${left} XP nữa là đạt.`}</p>
      </Card>
      {home.quests.length > 0 && (
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Nhiệm vụ</h2>
            <Link href="/quests" className="text-sm text-brand font-semibold">
              Xem hết
            </Link>
          </div>
          {home.quests.slice(0, 3).map((q) => {
            const done = q.status !== "ACTIVE" || q.progress >= q.target;
            return (
              <div key={q.id} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2.5 text-sm">
                  <span className="font-medium">{q.title}</span>
                  <span className="text-ink-3 flex-none">
                    {done ? (
                      <span className="flex items-center gap-1 text-ok font-semibold">
                        <Check size={16} aria-hidden />
                        Xong
                      </span>
                    ) : (
                      `${q.progress}/${q.target}`
                    )}
                  </span>
                </div>
                <Bar value={(q.progress / Math.max(1, q.target)) * 100} tone={done ? "ok" : "brand"} label={q.title} />
              </div>
            );
          })}
        </Card>
      )}
      <Card>
        <div className="flex items-center gap-3.5">
          <span className="flex items-center justify-center size-11.5 flex-none rounded-[14px] bg-violet-soft text-violet flex-none">
            <Layers size={22} aria-hidden />
          </span>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <h2 className="text-base font-semibold">{due.count ? `${due.count} thẻ đến hạn` : "Chưa có thẻ đến hạn"}</h2>
            <span className="text-sm text-ink-3">{due.count ? `Khoảng ${due.minutes} phút` : "Học bài mới để có thẻ ôn"}</span>
          </div>
          {due.count > 0 && (
            <Btn kind="sec" size={44} href="/review">
              Ôn
            </Btn>
          )}
        </div>
      </Card>
      {league && (
        <Card className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">{league.joined ? `Hạng ${league.tierName}` : "Giải đấu tuần"}</h2>
            <Link href="/league" className="text-sm text-brand font-semibold">
              Bảng tuần
            </Link>
          </div>
          <p className="text-sm leading-[1.5] text-ink-2">
            {league.joined && league.rank
              ? `Bạn đang đứng thứ ${league.rank} trên ${league.size}, tuần này có ${league.xp} XP.`
              : "Học một bài để vào bảng đấu của tuần này."}
          </p>
        </Card>
      )}
    </>
  );
}

export { hasHan };

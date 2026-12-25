"use client";

import { Btn, ErrorState, Field, IconTile, Notice, Pills, SkeletonList, ToggleRow, errorMessage, Loading, type Tone } from "@/components/kit";
import { qk } from "@/hooks/useLearn";
import { useRouter } from "@/i18n/routing";
import { isZh } from "@/lib/lang";
import { enablePush, pushSupported } from "@/lib/push";
import { appApi, learnApi, meApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useStartStore } from "@/stores/useStartStore";
import type { LearnGoal } from "@/types/v2";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  CalendarCheck,
  CircleCheck,
  Gauge,
  GraduationCap,
  Info,
  MessagesSquare,
  Moon,
  Plane,
  Sprout,
  Sunrise,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { OptionCard, StepFrame } from "./StepFrame";

const Tick = () => <CircleCheck size={22} aria-hidden className="flex-none" />;

export function LanguageStep() {
  const router = useRouter();
  const { lang, set } = useStartStore();
  const authed = useAuthStore((s) => s.isAuthenticated);
  const pre = useSearchParams().get("khoa");
  const q = useQuery({ queryKey: ["courses"], queryFn: learnApi.courses, retry: 1 });
  useEffect(() => {
    if (pre) set({ lang: pre === "zh" ? "zh-Hans" : "en" });
  }, [pre, set]);
  const open = q.data?.filter((c) => c.isAvailable) ?? [];
  const chosen = open.find((c) => c.toLang === lang) ?? open[0];
  return (
    <StepFrame
      i={0}
      back={authed ? "/learn" : "/"}
      title="Bạn muốn học tiếng gì?"
      desc="Học thêm tiếng thứ hai lúc nào cũng được."
      foot={
        <Btn
          block
          size={56}
          disabled={!chosen}
          onClick={() => {
            set({ lang: chosen!.toLang, courseId: chosen!.id, examCode: undefined, placement: undefined });
            appApi.track([{ name: "course_selected", props: { course: chosen!.slug } }]).catch(() => {});
            router.push("/start/goal");
          }}
        >
          Tiếp tục
        </Btn>
      }
    >
      {q.isPending && <SkeletonList rows={2} />}
      {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} className="py-6" />}
      {q.data && !open.length && <p className="text-[15px] text-ink-2 leading-[1.55]">Chưa có khóa học nào đang mở. Bạn quay lại sau nhé.</p>}
      <div role="radiogroup" aria-label="Ngôn ngữ" className="flex flex-col gap-3">
        {open.map((c) => {
          const zh = isZh(c.toLang);
          const on = c.id === chosen?.id;
          return (
            <OptionCard
              key={c.id}
              on={on}
              onClick={() => set({ lang: c.toLang })}
              lead={
                <span className={zh ? "flex items-center justify-center size-12 flex-none rounded-[14px] bg-plum text-on-brand font-bold text-[17px] font-hanzi" : "flex items-center justify-center size-12 flex-none rounded-[14px] bg-brand text-on-brand font-bold text-[17px]"}>{zh ? "中" : "EN"}</span>
              }
              title={zh ? "Tiếng Trung" : "Tiếng Anh"}
              desc={zh ? `Pinyin, ${c.levels.filter((l) => /HSK/.test(l)).join(", ") || "HSK"}, giản thể` : `${c.levels[0]} đến ${c.levels[c.levels.length - 1]}, nối sang TOEIC, IELTS, VSTEP, Aptis`}
              right={on && <Tick />}
            />
          );
        })}
      </div>
      <p className="flex items-center items-start gap-2 text-[13px] leading-[1.5] text-ink-3">
        <Info size={17} className="flex-none mt-0.5" aria-hidden />
        Tiếng Nhật và tiếng Hàn sẽ mở sau bản 2.0.
      </p>
    </StepFrame>
  );
}

const GOALS: { v: LearnGoal; icon: LucideIcon; tone: Tone; t: string }[] = [
  { v: "DAILY", icon: MessagesSquare, tone: "brand", t: "Giao tiếp hằng ngày" },
  { v: "WORK", icon: BriefcaseBusiness, tone: "amber", t: "Đi làm, làm việc với đối tác" },
  { v: "EXAM", icon: GraduationCap, tone: "ok", t: "Thi chứng chỉ" },
  { v: "TRAVEL", icon: Plane, tone: "violet", t: "Du học, du lịch" },
];

export function GoalStep() {
  const router = useRouter();
  const { goal, examCode, lang, set } = useStartStore();
  const exams = isZh(lang) ? ["HSK"] : ["VSTEP", "TOEIC", "IELTS", "APTIS"];
  return (
    <StepFrame
      i={1}
      back="/start/language"
      title="Bạn học để làm gì?"
      desc="Chúng tôi chọn chủ đề và lời nhắc theo mục tiêu này."
      foot={
        <Btn block size={56} onClick={() => router.push("/start/daily-goal")}>
          Tiếp tục
        </Btn>
      }
    >
      <div role="radiogroup" aria-label="Mục tiêu" className="flex flex-col gap-2.5">
        {GOALS.map((g) => (
          <OptionCard
            key={g.v}
            on={goal === g.v}
            onClick={() => set({ goal: g.v, examCode: g.v === "EXAM" ? examCode : undefined })}
            lead={<IconTile icon={g.icon} tone={g.tone} size={44} />}
            title={g.t}
            right={goal === g.v && <Tick />}
          />
        ))}
      </div>
      {goal === "EXAM" && (
        <div className="flex flex-col gap-2.5">
          <h2 className="text-[15px] font-semibold">Bạn nhắm kỳ thi nào?</h2>
          <Pills
            label="Kỳ thi"
            value={examCode ?? "NONE"}
            onChange={(v) => set({ examCode: v === "NONE" ? undefined : v })}
            items={[...exams.map((e) => ({ value: e, label: e === "APTIS" ? "Aptis" : e })), { value: "NONE", label: "Chưa rõ" }]}
          />
        </div>
      )}
    </StepFrame>
  );
}

const DAYS = [
  { xp: 10, t: "5 phút", d: "10 XP, khoảng 1 bài" },
  { xp: 20, t: "10 phút", d: "20 XP, khoảng 2 bài" },
  { xp: 30, t: "15 phút", d: "30 XP, khoảng 3 bài" },
  { xp: 50, t: "25 phút", d: "50 XP, khoảng 5 bài" },
] as const;

export function DailyGoalStep() {
  const router = useRouter();
  const { dailyGoalXp, set } = useStartStore();
  const cur = DAYS.find((d) => d.xp === dailyGoalXp)!;
  return (
    <StepFrame
      i={2}
      back="/start/goal"
      title="Mỗi ngày bạn dành bao lâu?"
      desc="Đổi được bất cứ lúc nào trong Hồ sơ."
      foot={
        <Btn block size={56} onClick={() => router.push("/start/reminder")}>
          Tôi cam kết {cur.t} mỗi ngày
        </Btn>
      }
    >
      <div role="radiogroup" aria-label="Mục tiêu mỗi ngày" className="flex flex-col gap-2.5">
        {DAYS.map((d) => (
          <OptionCard
            key={d.xp}
            on={d.xp === dailyGoalXp}
            onClick={() => set({ dailyGoalXp: d.xp })}
            lead={<span className="font-heading tracking-[-0.01em] text-balance text-[22px] font-extrabold w-23 flex-none">{d.t}</span>}
            desc={d.d}
            right={d.xp === dailyGoalXp && <Tick />}
          />
        ))}
      </div>
      <div className="p-4 rounded-[16px] bg-ground flex items-center items-start gap-3">
        <CalendarCheck size={22} className="flex-none" aria-hidden />
        <p className="text-sm leading-[1.55] text-ink-2">
          Mỗi đơn vị có 7 bài. Với {cur.t} mỗi ngày, bạn đi hết một đơn vị trong khoảng{" "}
          {Math.ceil(7 / (dailyGoalXp / 10))} ngày.
        </p>
      </div>
    </StepFrame>
  );
}

const TIMES = [
  { t: "07:00", l: "Buổi sáng, 7:00", icon: Sunrise, tone: "amber" },
  { t: "12:15", l: "Giờ nghỉ trưa, 12:15", icon: Utensils, tone: "ok" },
  { t: "20:30", l: "Buổi tối, 20:30", icon: Moon, tone: "violet" },
] as const;

export function ReminderStep() {
  const router = useRouter();
  const { reminder, set } = useStartStore();
  const [canPush, setCanPush] = useState(true);
  useEffect(() => setCanPush(pushSupported()), []);
  const [msg, setMsg] = useState<string | null>(null);
  const go = () => router.push("/start/level");
  const enable = async () => {
    let r = { ...reminder, enabled: true };
    if (r.push && canPush && Notification.permission === "default") await Notification.requestPermission();
    if (r.push && (!canPush || Notification.permission === "denied")) {
      r = { ...r, push: false, email: true };
      set({ reminder: r });
      return setMsg(
        "Trình duyệt đang chặn thông báo nên chúng tôi sẽ nhắc qua email. Muốn bật lại, bấm biểu tượng ổ khóa cạnh địa chỉ trang rồi cho phép Thông báo.",
      );
    }
    set({ reminder: r });
    go();
  };
  return (
    <StepFrame
      i={3}
      back="/start/daily-goal"
      title="Nhắc bạn lúc mấy giờ?"
      desc="Tối đa một lời nhắc mỗi ngày. Không gửi khi bạn đã học xong."
      foot={
        <>
          <Btn block size={56} onClick={msg ? go : () => void enable()}>
            {msg ? "Tiếp tục" : "Bật nhắc"}
          </Btn>
          <Btn
            block
            kind="txt"
            onClick={() => {
              set({ reminder: { ...reminder, enabled: false } });
              go();
            }}
          >
            Để sau
          </Btn>
        </>
      }
    >
      <div role="radiogroup" aria-label="Giờ nhắc" className="flex flex-col gap-2.5">
        {TIMES.map((x) => (
          <OptionCard
            key={x.t}
            on={reminder.time === x.t}
            onClick={() => set({ reminder: { ...reminder, time: x.t } })}
            lead={<IconTile icon={x.icon} tone={x.tone} size={44} />}
            title={x.l}
            right={reminder.time === x.t && <Tick />}
          />
        ))}
      </div>
      <Field label="Giờ khác" type="time" value={reminder.time} onChange={(e) => e.target.value && set({ reminder: { ...reminder, time: e.target.value } })} />
      <div className="flex flex-col">
        <ToggleRow
          title="Thông báo đẩy"
          desc={canPush ? "Trình duyệt sẽ hỏi quyền sau khi bạn bấm Bật nhắc" : "Trình duyệt này không hỗ trợ thông báo đẩy"}
          checked={reminder.push && canPush}
          disabled={!canPush}
          onChange={(push) => set({ reminder: { ...reminder, push, email: push ? reminder.email : true } })}
        />
        <ToggleRow title="Email" checked={reminder.email} onChange={(email) => set({ reminder: { ...reminder, email } })} />
      </div>
      {msg && <Notice icon={Info}>{msg}</Notice>}
    </StepFrame>
  );
}

export function LevelStep() {
  const router = useRouter();
  const { level, lang, set } = useStartStore();
  const authed = useAuthStore((s) => s.isAuthenticated);
  const zh = isZh(lang);
  const go = () =>
    router.push(authed ? "/start/finish" : `/register?redirect=${encodeURIComponent("/start/finish")}`);
  return (
    <StepFrame
      i={4}
      back="/start/reminder"
      title={`Bạn đã biết ${zh ? "tiếng Trung" : "tiếng Anh"} đến đâu?`}
      foot={
        <>
          <Btn block size={56} onClick={go}>
            {level === "NEW" ? "Vào bài đầu tiên" : "Làm bài xếp lớp"}
          </Btn>
          {!authed && <p className="text-center text-[13px] leading-[1.5] text-ink-3">Bước sau tạo tài khoản miễn phí để lưu tiến độ của bạn.</p>}
        </>
      }
    >
      <div role="radiogroup" aria-label="Trình độ" className="flex flex-col gap-3">
        <OptionCard
          on={level === "NEW"}
          onClick={() => set({ level: "NEW" })}
          lead={<IconTile icon={Sprout} tone="ok" size={44} />}
          title="Tôi mới bắt đầu"
          desc={zh ? "Vào phần Nhập môn pinyin" : "Vào bài 1 của A1 ngay"}
          right={level === "NEW" && <Tick />}
        />
        <OptionCard
          on={level === "SOME"}
          onClick={() => set({ level: "SOME" })}
          lead={<IconTile icon={Gauge} size={44} />}
          title="Tôi biết một ít"
          desc="Làm bài xếp lớp 5 đến 8 phút, đặt bạn vào đúng đơn vị"
          right={level === "SOME" && <Tick />}
        />
      </div>
    </StepFrame>
  );
}

/** Lưu lựa chọn vào tài khoản rồi đưa sang xếp lớp hoặc bài đầu tiên. */
export function FinishStep() {
  const router = useRouter();
  const qc = useQueryClient();
  const authed = useAuthStore((s) => s.isAuthenticated);
  const [error, setError] = useState<unknown>(null);
  const [tick, setTick] = useState(0);
  const ran = useRef(-1);
  useEffect(() => {
    if (!authed || ran.current === tick) return;
    ran.current = tick;
    void (async () => {
      setError(null);
      const s = useStartStore.getState();
      try {
        const courses = await learnApi.courses();
        const course = courses.find((c) => c.id === s.courseId) ?? courses.find((c) => c.toLang === s.lang) ?? courses[0];
        if (!course) throw new Error("Chưa có khóa học nào đang mở.");
        await learnApi.enroll({ courseId: course.id, goal: s.goal, examCode: s.examCode, dailyGoalXp: s.dailyGoalXp });
        s.set({ courseId: course.id });
        await meApi
          .saveSettings({
            learning: { dailyGoalXp: s.dailyGoalXp },
            reminder: { enabled: s.reminder.enabled, time: s.reminder.time, channels: { push: s.reminder.push, email: s.reminder.email } },
          })
          .catch(() => {});
        if (s.reminder.enabled && s.reminder.push) await enablePush().catch(() => {});
        await learnApi.finishOnboarding().catch(() => {});
        await qc.invalidateQueries({ queryKey: ["learn"] });
        void qc.invalidateQueries({ queryKey: qk.settings });
        if (s.level === "SOME") return router.replace("/placement-test");
        const path = await learnApi.path(course.id).catch(() => null);
        const first = path?.sections.flatMap((x) => x.units).flatMap((u) => u.lessons).find((l) => l.status === "CURRENT");
        router.replace(first ? `/learn/lesson/${first.id}` : "/learn");
      } catch (e) {
        setError(e);
      }
    })();
  }, [authed, tick, qc, router]);
  useEffect(() => {
    if (!authed) {
      const t = setTimeout(() => {
        if (!useAuthStore.getState().isAuthenticated) router.replace(`/login?redirect=${encodeURIComponent("/start/finish")}`);
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [authed, router]);
  return (
    <div className="flex flex-col justify-center min-h-dvh bg-surface">
      {error ? (
        <ErrorState error={error} title="Chưa lưu được lựa chọn" onRetry={() => setTick((t) => t + 1)} />
      ) : (
        <Loading label="Đang chuẩn bị đường học của bạn" />
      )}
      {error ? <span className="sr-only">{errorMessage(error)}</span> : null}
    </div>
  );
}

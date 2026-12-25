"use client";

import { errorMessage, Loading, Modal } from "@/components/kit";
import { qk, useHome, useMyCourses } from "@/hooks/useLearn";
import { Link, useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { learnApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { MyCourse } from "@/types/v2";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, CircleCheck, Plus } from "lucide-react";
import { useState } from "react";

export function CourseBadge({ toLang, size = 28 }: { toLang?: string; size?: number }) {
  const zh = toLang === "zh-Hans";
  return (
    <span
      className={cn("flex items-center justify-center flex-none font-bold text-on-brand", zh ? "bg-plum font-hanzi" : "bg-brand")}
      style={{ width: size, height: size, borderRadius: size * 0.29, fontSize: size > 40 ? 17 : 12 }}
      aria-hidden
    >
      {zh ? "中" : "EN"}
    </span>
  );
}

export const courseName = (toLang?: string) => (toLang === "zh-Hans" ? "Tiếng Trung" : "Tiếng Anh");

export const unitLine = (c: MyCourse) =>
  [
    c.currentUnit && `${c.currentUnit.sectionLevel}, đơn vị ${c.currentUnit.order}`,
    c.todayXp > 0 && `hôm nay ${c.todayXp} XP`,
  ]
    .filter(Boolean)
    .join(", ") || `${c.completedUnits}/${c.unitCount} đơn vị`;

/** Nút khóa học trên thanh đầu trang và hộp đổi khóa. */
export function CourseSwitch() {
  const [open, setOpen] = useState(false);
  const home = useHome();
  const mine = useMyCourses();
  const qc = useQueryClient();
  const router = useRouter();
  const toast = useToastStore((s) => s.addToast);
  const activate = useMutation({
    mutationFn: (id: string) => learnApi.activate(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["learn"] });
      setOpen(false);
      router.push("/learn");
    },
    onError: (e) => toast(errorMessage(e), "error"),
  });
  const active = home.data?.course;
  if (!active)
    return (
      <Link href="/start/language" className="flex items-center gap-2 no-underline text-ink h-11 px-3.5 rounded-[12px] border border-line bg-surface text-sm font-semibold whitespace-nowrap">
        <Plus size={16} aria-hidden />
        Chọn khóa
      </Link>
    );
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2.5 text-ink h-11 pl-2 pr-3 rounded-[12px] border border-line bg-surface hover:bg-ground"
      >
        <CourseBadge toLang={active.course.toLang} />
        <span className="text-sm font-semibold whitespace-nowrap">{courseName(active.course.toLang)}</span>
        <ChevronDown size={16} aria-hidden />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Khóa của bạn" width={460}>
        {mine.isLoading ? (
          <Loading />
        ) : (
          <div className="flex flex-col gap-3">
            {(mine.data ?? [active]).map((c) => {
              const on = c.course.id === active.course.id;
              return (
                <button
                  key={c.course.id}
                  type="button"
                  aria-pressed={on}
                  disabled={activate.isPending}
                  onClick={() => (on ? setOpen(false) : activate.mutate(c.course.id))}
                  className={cn("flex items-center gap-3.5 p-4 rounded-[16px] text-left text-ink", on ? "bg-brand-soft border-2 border-brand" : "border border-line hover:bg-ground")}
                >
                  <CourseBadge toLang={c.course.toLang} size={48} />
                  <span className="flex flex-col gap-0.75 min-w-0 flex-1">
                    <span className="font-semibold text-base">{courseName(c.course.toLang)}</span>
                    <span className="text-sm text-ink-2">{unitLine(c)}</span>
                  </span>
                  {on && <CircleCheck size={22} aria-label="Đang học" />}
                </button>
              );
            })}
          </div>
        )}
        <Link
          href="/start/language"
          onClick={() => setOpen(false)}
          className="flex items-center justify-center gap-2 h-12 rounded-[14px] border border-line no-underline text-ink font-semibold hover:bg-ground"
        >
          <Plus size={18} aria-hidden />
          Thêm khóa
        </Link>
      </Modal>
    </>
  );
}


"use client";

import { Area, Btn, ErrorState, GuestGate, H1, H2, Loading, P, RouteLine, errorMessage } from "@/components/kit";
import { cn } from "@/lib/utils";
import { courseApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import type { VideoCourse } from "@/types/v2";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download, Star } from "lucide-react";
import { useState } from "react";
import { isDone, lessonsOf, progressOf, useCourse } from "./data";

/** Vẽ giấy xác nhận thành ảnh PNG ngay trên máy. Không gọi là chứng chỉ. */
async function paper(name: string, c: VideoCourse, n: number) {
  await document.fonts.ready;
  const cv = document.createElement("canvas");
  cv.width = 1754;
  cv.height = 1240;
  const g = cv.getContext("2d")!;
  const css = getComputedStyle(document.body);
  const hd = getComputedStyle(document.querySelector("h1") ?? document.body).fontFamily;
  const put = (t: string, y: number, font: string, color: string) => {
    g.font = font;
    g.fillStyle = color;
    const words = t.split(" ");
    const lines = [""];
    for (const w of words) {
      const k = lines.length - 1;
      if (g.measureText(`${lines[k]} ${w}`).width > 1400) lines.push(w);
      else lines[k] = `${lines[k]} ${w}`.trim();
    }
    lines.forEach((l, i) => g.fillText(l, 877, y + i * parseInt(font.split("px")[0].split(" ").pop()!) * 1.2));
    return (lines.length - 1) * parseInt(font.split("px")[0].split(" ").pop()!) * 1.2;
  };
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 1754, 1240);
  g.strokeStyle = "#2B417E";
  g.lineWidth = 10;
  g.strokeRect(50, 50, 1654, 1140);
  g.beginPath();
  g.moveTo(477, 210);
  g.lineTo(1277, 210);
  g.stroke();
  [477, 744, 1010, 1277].forEach((x, i) => {
    g.beginPath();
    g.arc(x, 210, 20, 0, 7);
    g.fillStyle = i === 3 ? "#FFB71B" : "#2B417E";
    g.fill();
  });
  g.textAlign = "center";
  const bd = css.fontFamily;
  put("LingoArena", 330, `800 46px ${hd}`, "#2B417E");
  put("Giấy xác nhận hoàn thành khóa học", 450, `800 66px ${hd}`, "#16213F");
  put("Xác nhận người học", 560, `400 34px ${bd}`, "#4A5573");
  const a = put(name, 650, `800 72px ${hd}`, "#16213F");
  put(`đã học xong ${n} bài của khóa`, 745 + a, `400 34px ${bd}`, "#4A5573");
  const b = put(c.title, 830 + a, `700 54px ${hd}`, "#2B417E");
  put(`Ngày ${new Date().toLocaleDateString("vi-VN")}`, 930 + a + b, `400 32px ${bd}`, "#16213F");
  put("Giấy này ghi nhận việc học trên LingoArena, không thay cho chứng chỉ ngoại ngữ.", 1120, `400 26px ${bd}`, "#4A5573");
  const el = document.createElement("a");
  el.href = cv.toDataURL("image/png");
  el.download = `xac-nhan-${c.slug}.png`;
  el.click();
}

export function CourseDone({ id: slug }: { id: string }) {
  const q = useCourse(slug);
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const toast = useToastStore((s) => s.addToast);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const send = useMutation({
    mutationFn: () => courseApi.review(q.data!.id, { rating: stars, comment: text.trim() || undefined }),
    onSuccess: () => {
      toast("Đã gửi nhận xét, cảm ơn bạn.", "success");
      void qc.invalidateQueries({ queryKey: ["course", slug] });
    },
    onError: (e) => toast(errorMessage(e, "Chưa gửi được nhận xét."), "error"),
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} title="Không mở được khóa học này" />;
  const c = q.data;
  const all = lessonsOf(c);
  const done = all.filter((l) => isDone(c, l.id)).length;
  const quiz = all.flatMap((l) => progressOf(c, l.id)?.lastPositionJson?.quiz ?? []);
  const avg = quiz.length ? Math.round((quiz.reduce((n, x) => n + x.ok / Math.max(1, x.total), 0) / quiz.length) * 100) : null;
  const left = all.length - done;
  if (left > 0 || !all.length)
    return (
      <GuestGate>
        <div className="flex items-center justify-center py-8">
          <section className="flex flex-col items-center text-center gap-5 max-w-140 w-full p-6 sm:p-10 rounded-[28px] bg-surface border border-line-2">
            <H1>{all.length ? `Còn ${left} bài nữa là xong` : "Khóa này chưa có bài"}</H1>
            <P className="text-[17px]">Học hết các bài thì trang này mở giấy xác nhận.</P>
            <Btn href={`/courses/${slug}`}>Về trang khóa học</Btn>
          </section>
        </div>
      </GuestGate>
    );
  const name = user?.fullName || "Người học";
  return (
    <GuestGate>
      <div className="flex items-center justify-center py-2 sm:py-8">
        <section className="flex flex-col items-center text-center gap-5.5 max-w-150 w-full p-6 sm:p-10 rounded-[28px] bg-surface border border-line-2">
          <RouteLine total={4} current={4} dot={22} thickness={8} />
          <H1>Xong khóa {c.title}</H1>
          <P className="text-[17px]">
            {all.length} bài{c.estimatedMinutes ? `, khoảng ${c.estimatedMinutes >= 60 ? `${Math.round((c.estimatedMinutes / 60) * 10) / 10}`.replace(".", ",") + " giờ" : `${c.estimatedMinutes} phút`}` : ""}
            {avg != null ? `, điểm bài tập trung bình ${avg}%` : ""}.
          </P>
          <div className="flex items-center flex-wrap justify-center gap-2.5">
            <Btn icon={Download} onClick={() => void paper(name, c, all.length)}>
              Tải giấy xác nhận
            </Btn>
            <Btn kind="sec" href={c.examType ? "/exams" : "/courses"}>
              {c.examType ? "Làm đề thi thử" : "Xem khóa khác"}
            </Btn>
          </div>
          <div className="w-full flex flex-col gap-2.5 pt-3.5 border-t border-line-2">
            <H2 className="text-lg">Khóa học này thế nào?</H2>
            <div role="radiogroup" aria-label="Số sao" className="flex items-center justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} sao`} onClick={() => setStars(n)} className={cn("flex items-center justify-center size-12 flex-none rounded-[14px] cursor-pointer", n <= stars ? "bg-gold text-ink-fixed" : "bg-line-2 text-ink-2")}>
                  <Star size={22} className={n <= stars ? "fill-current" : ""} aria-hidden />
                </button>
              ))}
            </div>
            <Area label="Nhận xét" rows={3} maxLength={1000} placeholder="Điều gì hữu ích, điều gì chưa ổn?" value={text} onChange={(e) => setText(e.target.value)} className="text-left" />
            <Btn kind="sec" disabled={!stars || send.isPending || send.isSuccess} onClick={() => send.mutate()}>
              {send.isSuccess ? "Đã gửi" : "Gửi nhận xét"}
            </Btn>
          </div>
        </section>
      </div>
    </GuestGate>
  );
}

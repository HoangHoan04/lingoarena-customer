"use client";

import { Btn, Card, Chip, Empty, ErrorState, GuestGate, H2, SkeletonList, IconTile, errorMessage, type Tone } from "@/components/kit";
import { PageHead, TwoCol } from "@/components/shell";
import { useOnline } from "@/hooks/useOnline";
import { useRouter } from "@/i18n/routing";
import { examOf, skillOf } from "@/lib/exams";
import { playSuccessSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { assessmentService } from "@/services/assessment.service";
import { errorCode } from "@/services/v2/http";
import { useToastStore } from "@/stores/useToastStore";
import { useQuery } from "@tanstack/react-query";
import { Check, CircleCheck, FileX2, Gem, Mic, Volume2, Wifi, WifiOff, type LucideIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { minutesText } from "./data";

function Row({ icon: Icon, tone, title, desc, right }: { icon: LucideIcon; tone: Tone; title: string; desc: string; right: React.ReactNode }) {
  return (
    <div className="flex items-center flex-wrap gap-3.5 py-3.5 border-b border-line-2 last:border-0">
      <IconTile icon={Icon} tone={tone} />
      <span className="flex flex-col gap-0.5 min-w-0 flex-1 min-w-30">
        <span className="text-base font-semibold">{title}</span>
        <span className="text-sm text-ink-2">{desc}</span>
      </span>
      {right}
    </div>
  );
}

const NOTES = ["Đồng hồ chạy trên máy chủ, đóng trang vẫn tính giờ.", "Bài lưu tự động sau mỗi câu.", "Mất mạng: cứ làm tiếp, hệ thống gửi lại khi có mạng."];

export function ExamReady({ slug }: { slug: string }) {
  const router = useRouter();
  const paper = useSearchParams().get("paper") ?? (examOf(slug) ? "" : slug);
  const online = useOnline();
  const toast = useToastStore((s) => s.addToast);
  const q = useQuery({ queryKey: ["paper", paper], queryFn: () => assessmentService.bySlug(paper), enabled: !!paper, retry: 1 });
  const [mode, setMode] = useState<"exam" | "drill">("exam");
  const [mic, setMic] = useState<"ask" | "ok" | "no">("ask");
  const [busy, setBusy] = useState(false);
  const [quota, setQuota] = useState(false);
  const e = examOf(q.data?.examType?.code) ?? examOf(slug);
  const back = e ? `/practice/${e.slug}` : "/exams";
  const speaks = !!q.data?.sections?.some((s) => skillOf(`${s.examSkill?.code ?? ""} ${s.title}`) === "SPEAKING");
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then((p) => setMic(p.state === "granted" ? "ok" : p.state === "denied" ? "no" : "ask"))
      .catch(() => undefined);
  }, []);

  if (!paper || q.isError)
    return (
      <Empty
        icon={FileX2}
        tone="bad"
        title="Không mở được đề thi"
        action={
          <>
            {paper && <Btn onClick={() => q.refetch()}>Thử lại</Btn>}
            <Btn kind="sec" href={back}>
              Về danh sách đề
            </Btn>
          </>
        }
      >
        Đề có thể vừa được cập nhật. Thử lại, hoặc chọn đề khác.
      </Empty>
    );
  if (quota)
    return (
      <Empty
        icon={Gem}
        tone="gold"
        title="Bạn đã dùng hết lượt thi tháng này"
        action={
          <>
            <Btn href="/plans">Xem gói Plus</Btn>
            <Btn kind="sec" href={back}>
              Đề miễn phí khác
            </Btn>
          </>
        }
      >
        Lượt mới có vào đầu tháng sau. Phần luyện từng câu vẫn mở.
      </Empty>
    );
  if (q.isPending) return <SkeletonList rows={5} />;
  const a = q.data;
  const start = async () => {
    if (mode === "drill") return router.push(`/practice/${e?.slug ?? slug}/drill?paper=${paper}`);
    setBusy(true);
    try {
      const t = await assessmentService.start({ slug: paper });
      router.push(`/practice/attempts/${t.id}/run`);
    } catch (x) {
      setBusy(false);
      if (errorCode(x) === "QUOTA_EXCEEDED") return setQuota(true);
      toast(errorMessage(x, "Chưa vào được phòng thi."), "error", 6000);
    }
  };
  return (
    <GuestGate title="Đăng nhập để vào thi">
      <PageHead back={back} title={a.title} desc={[a.description, a.durationSeconds && `Khoảng ${minutesText(a.durationSeconds)}`, a.sections?.length && `${a.sections.length} phần`].filter(Boolean).join(", ")} />
      <TwoCol
        side={
          <Card className="flex flex-col gap-3.5">
            <H2>Lưu ý</H2>
            {(mode === "exam" ? NOTES : ["Không tính giờ, dừng lúc nào cũng được.", "Có đáp án và giải thích sau mỗi câu.", "Không tính vào lịch sử thi."]).map((x) => (
              <p key={x} className="flex items-center items-start gap-2.5 text-[15px] leading-[1.55]">
                <Check size={18} className="text-ok flex-none mt-0.75" aria-hidden />
                {x}
              </p>
            ))}
            <Btn size={56} block loading={busy} onClick={() => void start()}>
              {mode === "exam" ? "Vào thi" : "Bắt đầu luyện"}
            </Btn>
          </Card>
        }
      >
        <Card className="flex flex-col gap-1.5">
          <H2>Kiểm tra thiết bị</H2>
          <Row
            icon={Volume2}
            tone="brand"
            title="Loa hoặc tai nghe"
            desc="Bạn nghe được tiếng chuông chứ?"
            right={
              <Btn kind="sec" size={44} onClick={() => playSuccessSound()}>
                Phát thử
              </Btn>
            }
          />
          <Row
            icon={Mic}
            tone="ok"
            title="Micro"
            desc={mic === "no" ? "Đang bị chặn. Bạn vẫn thi được phần Nghe và Đọc." : speaks ? "Cần cho phần nói" : "Đề này không có phần nói"}
            right={
              mic === "ok" ? (
                <Chip tone="ok" icon={Check}>
                  Đã cho phép
                </Chip>
              ) : speaks && mic === "ask" ? (
                <Btn
                  kind="sec"
                  size={44}
                  onClick={() =>
                    navigator.mediaDevices
                      .getUserMedia({ audio: true })
                      .then((s) => {
                        s.getTracks().forEach((t) => t.stop());
                        setMic("ok");
                      })
                      .catch(() => setMic("no"))
                  }
                >
                  Cho phép
                </Btn>
              ) : (
                <Chip tone={mic === "no" ? "bad" : "mute"}>{mic === "no" ? "Bị chặn" : "Không cần"}</Chip>
              )
            }
          />
          <Row icon={online ? Wifi : WifiOff} tone={online ? "ok" : "bad"} title="Mạng" desc={online ? "Đang có mạng" : "Cần mạng để mở đề"} right={<Chip tone={online ? "ok" : "bad"}>{online ? "Tốt" : "Mất mạng"}</Chip>} />
        </Card>
        <Card className="flex flex-col gap-4">
          <H2>Bạn muốn thi thế nào?</H2>
          <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Cách làm bài">
            {(
              [
                ["exam", "Thi thử thật", "Tính giờ, không tạm dừng, xem đáp án khi nộp"],
                ["drill", "Luyện tập", "Không tính giờ, xem giải thích sau mỗi câu"],
              ] as const
            ).map(([v, t, d]) => (
              <button key={v} type="button" role="radio" aria-checked={mode === v} onClick={() => setMode(v)} className={cn("flex items-center justify-between gap-3 p-4.5 rounded-[16px] bg-surface text-ink text-left border-2", mode === v ? "border border-brand" : "border-line")}>
                <span className="flex flex-col gap-1">
                  <span className="text-base font-bold">{t}</span>
                  <span className="text-sm text-ink-2 leading-[1.5]">{d}</span>
                </span>
                {mode === v && <CircleCheck className="text-brand flex-none" aria-hidden />}
              </button>
            ))}
          </div>
        </Card>
      </TwoCol>
    </GuestGate>
  );
}

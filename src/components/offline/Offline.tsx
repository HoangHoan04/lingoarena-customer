"use client";

import { Btn, Card, Empty, IconTile, ListRow, Mixed, Modal, Notice, P, ToggleRow, errorMessage, useMounted } from "@/components/kit";
import { PageHead } from "@/components/shell/PageHead";
import { useOnline } from "@/hooks/useOnline";
import { flushOutbox, outboxSize } from "@/lib/exercise/outbox";
import { autoOn, clearPacks, onPacks, packBytes, packsRaw, readPacks, saveDue, saveUnit, setAuto, type Pack } from "@/lib/offline";
import { learnApi } from "@/services/v2";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToastStore } from "@/stores/useToastStore";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronRight, CloudUpload, Download, Wifi, WifiOff } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

const size = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1).replace(".", ",")} MB`);

function Cards({ pack, onClose }: { pack: Pack; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const r = pack.rows[i];
  const move = (d: number) => {
    setI((x) => (x + d + pack.rows.length) % pack.rows.length);
    setOpen(false);
  };
  const ago = new Date(pack.at).toLocaleDateString("vi-VN");
  return (
    <Modal open onClose={onClose} title={pack.title} width={480}>
      <P>
        Thẻ {i + 1} trên {pack.rows.length}, lưu ngày {ago}. Xem ở đây không tính vào lịch ôn.
      </P>
      <button type="button" onClick={() => setOpen(!open)} aria-live="polite" className="flex flex-col items-center justify-center text-center gap-2.5 p-6 rounded-[24px] bg-ground text-ink min-h-60">
        <span className="font-heading tracking-[-0.01em] text-balance text-[32px] font-extrabold leading-[1.3]">
          <Mixed>{r.text}</Mixed>
        </span>
        {open ? (
          <>
            {r.reading && <span className="text-[17px] text-ink-2">{r.reading}</span>}
            <span className="text-lg font-semibold">{r.meaningVi}</span>
            {r.example && (
              <span className="text-[15px] text-ink-2 leading-[1.5]">
                <Mixed>{r.example}</Mixed>
              </span>
            )}
          </>
        ) : (
          <span className="text-[15px] text-ink-3">Chạm để xem nghĩa</span>
        )}
      </button>
      <div className="flex items-center gap-2.5">
        <Btn kind="sec" className="flex-1" onClick={() => move(-1)}>
          Trước
        </Btn>
        <Btn className="flex-1" onClick={() => move(1)}>
          Tiếp
        </Btn>
      </div>
    </Modal>
  );
}

function Body() {
  const online = useOnline();
  const authed = useAuthStore((s) => s.isAuthenticated);
  const toast = useToastStore((s) => s.addToast);
  const qc = useQueryClient();
  useSyncExternalStore(onPacks, packsRaw, () => "");
  const packs = readPacks();
  const [auto, setA] = useState(autoOn);
  const [view, setView] = useState<Pack | null>(null);
  const [wait, setWait] = useState(outboxSize);
  const path = useQuery({ queryKey: ["learn", "path", "active"], queryFn: () => learnApi.path(), enabled: online && authed, retry: false });
  const units = path.data?.sections.flatMap((x) => x.units) ?? [];
  const at = units.findIndex((u) => u.status === "ACTIVE");
  const next = units.slice(Math.max(0, at), Math.max(0, at) + 3).filter((u) => !packs.some((p) => p.id === u.id));
  const save = useMutation({
    mutationFn: (u: { id: string; title: string } | "due") => (u === "due" ? saveDue() : saveUnit(u.id, u.title)),
    onSuccess: (_r, u) => {
      if (u === "due" && !readPacks().some((p) => p.id === "due")) toast("Hôm nay không có thẻ nào đến hạn.", "info");
    },
    onError: (e) => toast(errorMessage(e, e instanceof Error && !("response" in e) ? e.message : "Chưa lưu được."), "error"),
  });
  const send = useMutation({
    mutationFn: flushOutbox,
    onSuccess: () => {
      setWait(outboxSize());
      void qc.invalidateQueries({ queryKey: ["learn"] });
    },
  });
  return (
    <div className="flex flex-col gap-4.5 w-full mx-auto max-w-155">
      <PageHead title="Học khi mất mạng" />
      {online ? (
        <Notice tone="ok" icon={Wifi}>
          Bạn đang có mạng. Lưu sẵn từ và thẻ ở đây để xem lúc mất mạng.
        </Notice>
      ) : (
        <Notice tone="gold" icon={WifiOff} title="Bạn đang offline">
          Bài đang làm dở vẫn làm tiếp được nếu trang còn mở. Kết quả gửi lên khi có mạng lại.
        </Notice>
      )}
      {wait > 0 && (
        <Card className="flex items-center flex-wrap justify-between gap-3">
          <span className="flex items-center gap-3">
            <IconTile icon={CloudUpload} tone="gold" />
            <span className="text-[15px] font-semibold">{wait} bài đã xong, đang chờ gửi</span>
          </span>
          <Btn size={44} kind="sec" disabled={!online} loading={send.isPending} onClick={() => send.mutate()}>
            Gửi ngay
          </Btn>
        </Card>
      )}
      <Card className="py-1 sm:py-2">
        {packs.map((p) => (
          <ListRow key={p.id} icon={Check} tone="ok" title={p.title} desc={`${p.rows.length} từ, ${size(packBytes(p))}`} right={<ChevronRight size={18} className="text-ink-3" aria-hidden />} onClick={() => setView(p)} />
        ))}
        {online && authed && !packs.some((p) => p.id === "due") && (
          <ListRow
            icon={Download}
            title="Thẻ ôn hôm nay"
            desc="Xem từ và nghĩa"
            right={
              <Btn size={44} kind="sec" loading={save.isPending && save.variables === "due"} onClick={() => save.mutate("due")}>
                Lưu
              </Btn>
            }
          />
        )}
        {next.map((u) => (
          <ListRow
            key={u.id}
            icon={Download}
            title={`Đơn vị ${u.order}: ${u.title}`}
            desc={online ? "Từ mới của đơn vị" : "Cần mạng để tải"}
            right={
              <Btn
                size={44}
                kind="sec"
                loading={save.isPending && typeof save.variables === "object" && save.variables.id === u.id}
                onClick={() => save.mutate({ id: u.id, title: `Đơn vị ${u.order}: ${u.title}` })}
              >
                Lưu
              </Btn>
            }
          />
        ))}
        {!packs.length && !online && (
          <Empty icon={WifiOff} title="Chưa lưu gì trên máy này" className="py-8">
            Khi có mạng, mở lại trang này để lưu từ và thẻ ôn.
          </Empty>
        )}
        {!packs.length && online && !authed && (
          <Empty icon={Download} title="Đăng nhập để lưu bài" className="py-8" action={<Btn href="/login?redirect=/offline">Đăng nhập</Btn>} />
        )}
      </Card>
      <ToggleRow
        title="Tự lưu bài tiếp theo khi có Wi-Fi"
        checked={auto}
        onChange={(v) => {
          setAuto(v);
          setA(v);
        }}
      />
      {packs.length > 0 && (
        <div className="flex items-center flex-wrap justify-between gap-2">
          <span className="text-[15px] text-ink-2">Đang dùng {size(packs.reduce((a, p) => a + packBytes(p), 0))} trên máy</span>
          <Btn kind="txt" size={44} className="text-bad" onClick={clearPacks}>
            Xóa hết
          </Btn>
        </div>
      )}
      {view && <Cards pack={view} onClose={() => setView(null)} />}
    </div>
  );
}

export function Offline() {
  // Đọc bộ nhớ trình duyệt nên chỉ dựng sau khi trang đã chạy
  return useMounted() ? <Body /> : <PageHead title="Học khi mất mạng" />;
}

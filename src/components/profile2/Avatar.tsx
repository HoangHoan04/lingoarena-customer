"use client";

import { Av, Btn, IconBtn, Modal, ModalActions, TONE, errorMessage, initials, type Tone } from "@/components/kit";
import { cn } from "@/lib/utils";
import { authService } from "@/services/auth.service";
import { accountApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import { Upload, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const TONES: [Tone, string][] = [
  ["violet", "Tím"],
  ["brand", "Xanh đậm"],
  ["ok", "Xanh lá"],
  ["amber", "Hổ phách"],
  ["plum", "Mận"],
  ["bad", "Đỏ"],
];
const MAX = 5 * 1024 * 1024;
const BOX = 240;

const toBlob = (c: HTMLCanvasElement, q = 0.88) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Ảnh không đọc được."))), "image/jpeg", q));

/** Vẽ chữ cái đầu lên nền màu đang hiện trong khung xem trước. */
function drawInitials(name: string, el: HTMLElement) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const st = getComputedStyle(el);
  x.fillStyle = st.backgroundColor;
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = st.color;
  x.font = `700 96px ${st.fontFamily}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(initials(name), 128, 136);
  return c;
}

export function AvatarModal({ open, onClose, name, src, onSaved }: { open: boolean; onClose: () => void; name: string; src?: string | null; onSaved: () => Promise<void> }) {
  const toast = useToastStore((s) => s.addToast);
  const file = useRef<HTMLInputElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [tone, setTone] = useState<Tone | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<"" | "save" | "del">("");

  useEffect(() => () => void (img && URL.revokeObjectURL(img.src)), [img]);

  const close = () => {
    setImg(null);
    setTone(null);
    setErr("");
    onClose();
  };
  const pick = (f?: File) => {
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return setErr("Chọn ảnh JPG, PNG hoặc WEBP.");
    if (f.size > MAX) return setErr(`Ảnh nặng ${(f.size / 1048576).toFixed(1).replace(".", ",")} MB, tối đa 5 MB.`);
    const i = new Image();
    i.onload = () => {
      setErr("");
      setZoom(1);
      setPos({ x: 0, y: 0 });
      setImg(i);
    };
    i.onerror = () => setErr("Ảnh này không đọc được. Bạn thử ảnh khác nhé.");
    i.src = URL.createObjectURL(f);
  };
  // Ảnh luôn phủ kín khung vuông
  const scale = img ? (BOX / Math.min(img.naturalWidth, img.naturalHeight)) * zoom : 1;
  const clamp = (p: { x: number; y: number }, k = scale) => {
    if (!img) return p;
    const mx = (img.naturalWidth * k - BOX) / 2;
    const my = (img.naturalHeight * k - BOX) / 2;
    return { x: Math.max(-mx, Math.min(mx, p.x)), y: Math.max(-my, Math.min(my, p.y)) };
  };
  const setZ = (z: number) => {
    const next = Math.max(1, Math.min(4, z));
    setZoom(next);
    setPos((p) => clamp(p, (scale / zoom) * next));
  };
  const store = async (c: HTMLCanvasElement) => {
    try {
      return await accountApi.uploadImage(await toBlob(c));
    } catch {
      // Kho ảnh chưa bật thì giữ bản nhỏ ngay trong hồ sơ
      const s = document.createElement("canvas");
      s.width = s.height = 128;
      s.getContext("2d")!.drawImage(c, 0, 0, 128, 128);
      return s.toDataURL("image/jpeg", 0.82);
    }
  };
  const save = async (clear?: boolean) => {
    setBusy(clear ? "del" : "save");
    try {
      let url = "";
      if (!clear) {
        let c: HTMLCanvasElement;
        if (img) {
          c = document.createElement("canvas");
          c.width = c.height = 512;
          const k = 512 / BOX;
          const w = img.naturalWidth * scale * k;
          const h = img.naturalHeight * scale * k;
          c.getContext("2d")!.drawImage(img, 256 - w / 2 + pos.x * k, 256 - h / 2 + pos.y * k, w, h);
        } else c = drawInitials(name, face.current!.firstElementChild as HTMLElement);
        url = await store(c);
      }
      await authService.updateProfile({ avatarUrl: url });
      await onSaved();
      toast(clear ? "Đã xóa ảnh." : "Đã đổi ảnh đại diện.", "success");
      close();
    } catch (e) {
      setErr(errorMessage(e, "Chưa lưu được ảnh."));
    } finally {
      setBusy("");
    }
  };
  return (
    <Modal open={open} onClose={close} title="Ảnh đại diện" width={420}>
      {img ? (
        <div className="flex flex-col items-center gap-3">
          <div
            role="group"
            aria-label="Khung cắt ảnh, kéo để căn, phím mũi tên để dịch"
            tabIndex={0}
            className="relative overflow-hidden touch-none cursor-grab rounded-[16px] bg-line-2"
            style={{ width: BOX, height: BOX }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, ox: pos.x, oy: pos.y };
            }}
            onPointerMove={(e) => drag.current && setPos(clamp({ x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y }))}
            onPointerUp={() => (drag.current = null)}
            onKeyDown={(e) => {
              const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
              if (!d) return;
              e.preventDefault();
              setPos((p) => clamp({ x: p.x + d[0], y: p.y + d[1] }));
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.src}
              alt=""
              draggable={false}
              className="absolute left-1/2 top-1/2 max-w-none pointer-events-none"
              style={{ width: img.naturalWidth * scale, transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))` }}
            />
            <span aria-hidden className="absolute inset-0 rounded-full shadow-[0_0_0_200px_rgba(13,20,42,.5)] pointer-events-none" />
          </div>
          <div className="flex items-center gap-2 w-full">
            <IconBtn icon={ZoomOut} label="Thu nhỏ" onClick={() => setZ(zoom - 0.25)} />
            <input type="range" aria-label="Phóng to" min={1} max={4} step={0.05} value={zoom} onChange={(e) => setZ(Number(e.target.value))} className="min-w-0 flex-1 accent-brand" />
            <IconBtn icon={ZoomIn} label="Phóng to" onClick={() => setZ(zoom + 0.25)} />
          </div>
        </div>
      ) : (
        <>
          <div ref={face} className="flex items-center justify-center">
            <Av name={name} src={tone ? null : src} size={128} tone={tone ?? "violet"} />
          </div>
          <div className="flex items-center flex-wrap justify-center gap-3">
            {TONES.map(([t, label]) => {
              const on = tone === t;
              return (
                <button key={t} type="button" aria-label={`Nền màu ${label.toLowerCase()}`} aria-pressed={on} onClick={() => setTone(on ? null : t)} className={cn("size-12 rounded-full", TONE[t], on ? "border-3 border-ink" : "border border-line")} />
              );
            })}
          </div>
        </>
      )}
      <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ""))} />
      <Btn kind="sec" block icon={Upload} onClick={() => file.current?.click()}>
        {img ? "Chọn ảnh khác" : "Tải ảnh lên"}
      </Btn>
      {err ? (
        <p role="alert" className="text-sm text-bad text-center">
          {err}
        </p>
      ) : (
        <p className="text-sm text-ink-2 text-center">JPG, PNG hoặc WEBP, tối đa 5 MB</p>
      )}
      <ModalActions>
        {img ? (
          <Btn kind="sec" onClick={() => setImg(null)}>
            Bỏ ảnh này
          </Btn>
        ) : (
          <Btn kind="txt" className="text-bad" disabled={!src} loading={busy === "del"} onClick={() => void save(true)}>
            Xóa ảnh
          </Btn>
        )}
        <Btn disabled={!img && !tone} loading={busy === "save"} onClick={() => void save()}>
          Lưu
        </Btn>
      </ModalActions>
    </Modal>
  );
}

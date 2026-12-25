/** Thu âm WAV PCM 16 kHz một kênh (định dạng dịch vụ chấm phát âm cần). */

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: unknown) => void) | null;
};

export type Recording = { base64: string; mimeType: "audio/wav"; url: string; durationMs: number; transcript: string };
export type Recorder = { stop: () => Promise<Recording>; cancel: () => void };

function encodeWav(chunks: Float32Array[], from: number) {
  // Máy chủ nhận tối đa 4 MB, nên bài nói dài hơn 90 giây ghi ở 8 kHz
  const secs = chunks.reduce((n, c) => n + c.length, 0) / from;
  const RATE = secs > 90 ? 8000 : 16000;
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const all = new Float32Array(total);
  let o = 0;
  for (const c of chunks) {
    all.set(c, o);
    o += c.length;
  }
  const n = Math.floor((total * RATE) / from);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const str = (p: number, s: string) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  str(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, n * 2, true);
  const step = from / RATE;
  for (let i = 0; i < n; i++) {
    // Lấy trung bình các mẫu trong một bước để giảm nhiễu khi hạ tần số
    const a = Math.floor(i * step);
    const b = Math.max(a + 1, Math.min(total, Math.floor((i + 1) * step)));
    let sum = 0;
    for (let j = a; j < b; j++) sum += all[j];
    const s = Math.max(-1, Math.min(1, sum / (b - a)));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buf;
}

function toBase64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function startRecording({
  lang,
  onTranscript,
  onLevel,
}: {
  lang: string;
  onTranscript?: (t: string) => void;
  onLevel?: (v: number) => void;
}): Promise<Recorder> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Trình duyệt này không hỗ trợ ghi âm.");
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  });
  const ctx = new AudioContext();
  await ctx.resume();
  const src = ctx.createMediaStreamSource(stream);
  const node = ctx.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  node.onaudioprocess = (e) => {
    const d = e.inputBuffer.getChannelData(0);
    chunks.push(new Float32Array(d));
    let peak = 0;
    for (let i = 0; i < d.length; i += 8) peak = Math.max(peak, Math.abs(d[i]));
    onLevel?.(peak);
  };
  src.connect(node);
  node.connect(ctx.destination);

  let transcript = "";
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  let rec: Recognition | null = null;
  if (SR) {
    try {
      rec = new SR();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e) => {
        transcript = Array.from(e.results)
          .map((r) => r[0].transcript)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        onTranscript?.(transcript);
      };
      rec.onerror = () => {};
      rec.start();
    } catch {
      rec = null;
    }
  }
  const started = Date.now();
  const close = () => {
    node.disconnect();
    src.disconnect();
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close();
  };
  return {
    stop: async () => {
      rec?.stop();
      const rate = ctx.sampleRate;
      close();
      // Chờ một nhịp để nhận nốt chữ cuối cùng
      if (rec) await new Promise((r) => setTimeout(r, 350));
      const wav = encodeWav(chunks, rate);
      return {
        base64: toBase64(wav),
        mimeType: "audio/wav",
        url: URL.createObjectURL(new Blob([wav], { type: "audio/wav" })),
        durationMs: Date.now() - started,
        transcript,
      };
    },
    cancel: () => {
      rec?.abort();
      close();
    },
  };
}

export function micError(e: unknown) {
  const n = (e as { name?: string })?.name;
  if (n === "NotAllowedError") return "Trình duyệt đang chặn micro. Bấm biểu tượng ổ khóa cạnh địa chỉ trang để mở lại.";
  if (n === "NotFoundError") return "Không tìm thấy micro trên máy này.";
  return (e as { message?: string })?.message || "Chưa mở được micro.";
}

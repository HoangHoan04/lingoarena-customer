type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const ctor = () => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
export const canListen = () => !!ctor();

/** Nghe một câu rồi trả chữ. `end` luôn được gọi một lần, kèm câu nghe được hoặc mã lỗi. */
export function listenOnce(lang: string, on: { partial?: (t: string) => void; end: (text: string, error?: string) => void }) {
  const SR = ctor();
  if (!SR) {
    on.end("", "unsupported");
    return () => undefined;
  }
  const r = new SR();
  let text = "";
  let error: string | undefined;
  let dead = false;
  r.lang = lang;
  r.continuous = false;
  r.interimResults = true;
  r.onresult = (e) => {
    text = Array.from(e.results, (x) => x[0].transcript).join(" ").trim();
    on.partial?.(text);
  };
  r.onerror = (e) => {
    error = e.error;
  };
  r.onend = () => {
    if (!dead) on.end(text, error);
  };
  r.start();
  return () => {
    dead = true;
    r.abort();
  };
}

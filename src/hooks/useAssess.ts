import { useVoice } from "@/components/exercise/views-voice";
import { errorMessage } from "@/components/kit";
import type { Recording } from "@/lib/exercise/recorder";
import { hasHan } from "@/lib/lang";
import { pronApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import type { PronResult } from "@/types/v2";
import { useCallback, useState } from "react";
import { useSettings } from "./useLearn";

export type Assessed = { result: PronResult; mine: string; text: string };

/** Thu âm rồi chấm phát âm một câu. Dùng chung cho luyện nói, nói theo và thử thách phát âm. */
export function useAssess(text: string, onResult?: (r: Assessed) => void) {
  const { settings } = useSettings();
  const toast = useToastStore((s) => s.addToast);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Assessed | null>(null);
  const zh = hasHan(text);
  const voice = useVoice({
    lang: zh ? "zh-CN" : settings.learning.accent === "UK" ? "en-GB" : "en-US",
    onDone: useCallback(
      async (r: Recording) => {
        setBusy(true);
        try {
          const result = await pronApi.assess({
            text,
            lang: zh ? "zh-Hans" : "en",
            audioBase64: r.base64,
            mimeType: r.mimeType,
            transcript: r.transcript || undefined,
            durationMs: r.durationMs,
            keepRecording: settings.privacy.keepRecordings,
          });
          if (!result.available) toast("Dịch vụ chấm phát âm chưa sẵn sàng. Bạn vẫn nghe lại được bản ghi của mình.", "info", 5000);
          else if (!result.heard) return toast("Chúng tôi chưa nghe rõ. Nói lại gần micro hơn nhé.", "warning");
          const a = { result, mine: r.url, text };
          setRes(a);
          onResult?.(a);
        } catch (e) {
          toast(errorMessage(e, "Chưa chấm được câu này. Bạn thử lại nhé."), "error", 5000);
        } finally {
          setBusy(false);
        }
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [text, settings.privacy.keepRecordings],
    ),
  });
  return { voice, busy, res: res?.text === text ? res : null, clear: () => setRes(null) };
}

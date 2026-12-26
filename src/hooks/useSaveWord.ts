import { errorMessage } from "@/components/kit";
import { reviewApi } from "@/services/v2";
import { useToastStore } from "@/stores/useToastStore";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

/** Lưu từ vào sổ tay và lịch ôn. Từ không có trong từ điển thì lưu kèm nghĩa tự nhập. */
export function useSaveWord() {
  const qc = useQueryClient();
  const toast = useToastStore((s) => s.addToast);
  const [saved, setSaved] = useState<string[]>([]);
  const save = async (w: { id?: string; text: string; meaningVi?: string; note?: string; example?: string; exampleTranslation?: string }) => {
    const own = { word: w.text, note: w.note, example: w.example, exampleTranslation: w.exampleTranslation };
    try {
      if (w.id) {
        try {
          await reviewApi.add(w.id);
        } catch (e) {
          if (!w.meaningVi) throw e;
          await reviewApi.addCustomWord({ ...own, meaningVi: w.meaningVi });
        }
      } else await reviewApi.addCustomWord({ ...own, meaningVi: w.meaningVi ?? "" });
      setSaved((s) => [...s, w.text]);
      void qc.invalidateQueries({ queryKey: ["review"] });
      void qc.invalidateQueries({ queryKey: ["notebook"] });
      toast(`Đã lưu “${w.text}” vào sổ tay.`, "success");
      return true;
    } catch (e) {
      const s = (e as { response?: { status?: number } })?.response?.status;
      toast(s === 401 ? "Đăng nhập để lưu từ vào sổ tay." : errorMessage(e, "Chưa lưu được từ này."), "error");
      return false;
    }
  };
  return { save, saved };
}

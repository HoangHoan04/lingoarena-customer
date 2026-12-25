"use client";

import { cn } from "@/lib/utils";
import { useToastStore } from "@/stores/useToastStore";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { TONE } from "./display";

const KIND = {
  success: { tone: TONE.ok, icon: CircleCheck },
  error: { tone: TONE.bad, icon: CircleAlert },
  warning: { tone: TONE.gold, icon: TriangleAlert },
  info: { tone: TONE.brand, icon: Info },
};

/** Vùng hiện thông báo ngắn, đọc từ useToastStore. */
export function Toaster() {
  const { toasts, removeToast } = useToastStore();
  return (
    <div aria-live="polite" className="fixed inset-x-0 top-4 z-[70] flex flex-col items-center gap-2 px-4 pointer-events-none">
      {toasts.map((t) => {
        const k = KIND[t.type];
        return (
          <div key={t.id} className={cn("flex items-center gap-2.5 pl-4 pr-1.5 min-h-12 rounded-[14px] shadow-pop max-w-120 animate-rise pointer-events-auto", k.tone)}>
            <k.icon size={19} className="flex-none" aria-hidden />
            <span className="text-[15px] font-medium leading-[1.45] py-2.5">{t.message}</span>
            <button type="button" aria-label="Đóng thông báo" onClick={() => removeToast(t.id)} className="flex items-center justify-center size-9 flex-none flex-none">
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

"use client";

import { cn } from "@/lib/utils";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { IconBtn } from "./button";

/** Hộp thoại. `sheet` thì trượt lên từ cạnh dưới trên điện thoại. */
export function Modal({
  open,
  onClose,
  title,
  hideTitle,
  children,
  width = 520,
  sheet,
  dismissible = true,
  className,
}: {
  open: boolean;
  onClose?: () => void;
  title: string;
  hideTitle?: boolean;
  children: ReactNode;
  width?: number;
  sheet?: boolean;
  dismissible?: boolean;
  className?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && dismissible && onClose?.()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-[rgba(13,20,42,.58)] transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          style={{ maxWidth: width }}
          className={cn(
            "fixed z-50 flex flex-col gap-4.5 bg-surface text-ink shadow-pop w-full outline-none max-h-[calc(100dvh-32px)] overflow-y-auto transition duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0",
            sheet
              ? "inset-x-0 bottom-0 mx-auto p-5 pb-7 rounded-t-[24px] data-starting-style:translate-y-6 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-[24px] sm:p-7"
              : "left-1/2 top-1/2 w-[calc(100%-32px)] -translate-x-1/2 -translate-y-1/2 rounded-[24px] p-5 sm:p-7",
            className,
          )}
        >
          <div className={cn("flex items-center justify-between items-start gap-3", hideTitle && !dismissible && "sr-only", hideTitle && "absolute right-3 top-3")}>
            <Dialog.Title className={cn("font-heading tracking-[-0.01em] text-balance text-[22px] sm:text-2xl font-bold leading-[1.25] pt-1", hideTitle && "sr-only")}>{title}</Dialog.Title>
            {dismissible && <IconBtn icon={X} label="Đóng" onClick={onClose} className="-mr-2 -mt-1" />}
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ModalActions({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex items-center flex-wrap gap-2.5 [&>*]:min-w-0 [&>*]:flex-1", className)}>{children}</div>;
}

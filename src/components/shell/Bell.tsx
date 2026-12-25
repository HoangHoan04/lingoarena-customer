"use client";

import { Btn, IconBtn, Loading, P } from "@/components/kit";
import { NotiRow, useRead } from "@/components/notify/Notifications";
import { useHome } from "@/hooks/useLearn";
import { notificationService } from "@/services/notification.service";
import { Popover } from "@base-ui/react/popover";
import { useQuery } from "@tanstack/react-query";
import { Bell as BellIcon } from "lucide-react";
import { useState } from "react";

/** Chuông: máy tính mở bảng 5 mục mới nhất, điện thoại sang trang Thông báo. */
export function Bell() {
  const { data } = useHome();
  const n = data?.unreadNotifications ?? 0;
  const label = n ? `Thông báo, ${n} chưa đọc` : "Thông báo";
  const [open, setOpen] = useState(false);
  const read = useRead();
  const q = useQuery({ queryKey: ["notifications", "top"], queryFn: () => notificationService.mePagination(0, 5), enabled: open });
  const dot = n > 0 && <span aria-hidden className="absolute top-2 right-2 size-2.5 rounded-full bg-bad border-2 border-surface pointer-events-none" />;
  return (
    <>
      <span className="relative lg:hidden">
        <IconBtn icon={BellIcon} label={label} href="/notifications" />
        {dot}
      </span>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <span className="relative max-lg:hidden">
          <Popover.Trigger aria-label={label} className="flex items-center justify-center size-11 rounded-[12px] text-ink hover:bg-ground">
            <BellIcon size={21} aria-hidden />
          </Popover.Trigger>
          {dot}
        </span>
        <Popover.Portal>
          <Popover.Positioner sideOffset={8} align="end" className="z-40">
            <Popover.Popup className="flex flex-col w-100 rounded-[20px] bg-surface text-ink border border-line overflow-hidden shadow-pop outline-none">
              <div className="flex items-center justify-between p-3.5 pl-4.5 border-b border-line-2">
                <Popover.Title className="font-heading tracking-[-0.01em] text-balance text-lg font-bold">Thông báo</Popover.Title>
                {n > 0 && (
                  <Btn kind="txt" size={40} loading={read.all.isPending} onClick={() => read.all.mutate()}>
                    Đọc hết
                  </Btn>
                )}
              </div>
              <div className="max-h-[60dvh] overflow-y-auto">
                {q.isPending ? (
                  <Loading className="py-8" />
                ) : q.data?.data.length ? (
                  q.data.data.map((x) => (
                    <NotiRow
                      key={x.id}
                      n={x}
                      compact
                      onOpen={() => {
                        if (!x.readAt) read.one.mutate(x.id);
                        setOpen(false);
                      }}
                    />
                  ))
                ) : (
                  <P className="p-5 text-center">{q.isError ? "Chưa tải được thông báo." : "Chưa có thông báo."}</P>
                )}
              </div>
              <div className="p-2.5 border-t border-line-2">
                <Btn kind="txt" size={44} block href="/notifications" onClick={() => setOpen(false)}>
                  Xem tất cả
                </Btn>
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </>
  );
}

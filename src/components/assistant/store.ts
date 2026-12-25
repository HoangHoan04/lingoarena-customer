import { create } from "zustand";

/** Trạng thái chung của trợ lý, để cửa sổ nhỏ và trang lớn nối tiếp cùng một đoạn chat. */
export const useAssistant = create<{
  open: boolean;
  chatId: string | null;
  draft: string;
  setOpen: (open: boolean) => void;
  setChat: (chatId: string | null) => void;
  ask: (draft: string) => void;
}>((set) => ({
  open: false,
  chatId: null,
  draft: "",
  setOpen: (open) => set({ open }),
  setChat: (chatId) => set({ chatId }),
  ask: (draft) => set({ open: true, chatId: null, draft }),
}));

export const useTranslateDialog = create<{ open: boolean; text: string; show: (text?: string) => void; hide: () => void }>((set) => ({
  open: false,
  text: "",
  show: (text = "") => set({ open: true, text }),
  hide: () => set({ open: false }),
}));

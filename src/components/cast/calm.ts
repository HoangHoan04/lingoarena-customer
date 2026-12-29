import { useSyncExternalStore } from "react";

const media = () => window.matchMedia("(prefers-reduced-motion: reduce)");

/** Máy hoặc người học đã chọn giảm chuyển động. */
export const calm = () => document.documentElement.dataset.motion === "off" || media().matches;

export function onCalm(cb: () => void) {
  const m = media();
  m.addEventListener("change", cb);
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => {
    m.removeEventListener("change", cb);
    o.disconnect();
  };
}

export const useCalm = () => useSyncExternalStore(onCalm, calm, () => true);

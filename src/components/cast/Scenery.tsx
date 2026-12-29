import { cn } from "@/lib/utils";
import type { CSSProperties, ReactNode } from "react";
import { sceneAt, trainArt, trainSize } from "./scenes";

export function Train({ width, cars = 2, body, className, style }: { width: number; cars?: number; body?: string; className?: string; style?: CSSProperties }) {
  const { w, h } = trainSize(cars);
  return <svg aria-hidden viewBox={`0 0 ${w} ${h}`} width={width} height={(width * h) / w} className={cn("block flex-none", className)} style={style} dangerouslySetInnerHTML={{ __html: trainArt(cars, body) }} />;
}

/** Dải cảnh có đường ray, tàu chạy vào rồi dừng ở `at` phần trăm. */
export function Track({
  scene,
  at,
  stops = 0,
  lit = 0,
  body,
  height = 124,
  className,
  children,
}: {
  scene: number;
  at: number;
  stops?: number;
  lit?: number;
  body?: string;
  height?: number;
  className?: string;
  /** Nhân vật đứng trên sân ga, đặt bằng vị trí tuyệt đối. */
  children?: ReactNode;
}) {
  const s = sceneAt(scene);
  return (
    <div aria-hidden className={cn("relative overflow-hidden", className)} style={{ height, background: s.sky }}>
      <svg viewBox="0 0 600 130" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 w-full h-full dark:brightness-75" dangerouslySetInnerHTML={{ __html: `<rect width="600" height="130" fill="${s.sky}"/>${s.art}<rect y="110" width="600" height="20" fill="${s.ground}"/>` }} />
      <span className="absolute inset-x-0 bottom-2.5 h-1.25 bg-ink-fixed" />
      {stops > 0 && (
        <span className="absolute left-4 right-4 bottom-1.25 flex justify-between">
          {Array.from({ length: stops }, (_, i) => (
            <span key={i} className={cn("block size-3.75 rounded-full border-3 border-ink-fixed", i < lit ? "bg-[#FFB71B]" : "bg-white")} />
          ))}
        </span>
      )}
      <span className="absolute left-4 right-4 bottom-3 h-0">
        <span className="absolute bottom-0" style={{ left: `${at}%`, transform: `translateX(-${at}%)` }}>
          <Train width={118} cars={1} body={body} className="animate-arrive" />
        </span>
      </span>
      {children}
    </div>
  );
}

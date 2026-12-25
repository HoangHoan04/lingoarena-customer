"use client";

import type { Exercise } from "@/types/v2";
import type { ViewProps } from "./parts";
import { E01, E02, E06, E08, E09, E12, E14, E18, E19 } from "./views-choice";
import { E05, E07, E16, E17, E20, TileBuilder } from "./views-input";
import { E10, E11, E13 } from "./views-voice";

/** Những dạng tự có nút riêng, thanh dưới không hiện nút Kiểm tra. */
export const SELF_RUN = ["E09", "E10", "E11", "E13", "E16"];

export function ExerciseView({
  ex,
  onMute,
  ...rest
}: Omit<ViewProps<"E01">, "ex"> & { ex: Exercise; onMute?: () => void }) {
  switch (ex.type) {
    case "E01":
      return <E01 ex={ex} {...rest} />;
    case "E02":
      return <E02 ex={ex} {...rest} />;
    case "E03":
    case "E04":
      return <TileBuilder ex={ex} {...rest} />;
    case "E05":
      return <E05 ex={ex} {...rest} />;
    case "E06":
    case "E15":
      return <E06 ex={ex} {...rest} />;
    case "E07":
      return <E07 ex={ex} {...rest} />;
    case "E08":
      return <E08 ex={ex} {...rest} />;
    case "E09":
      return <E09 ex={ex} {...rest} />;
    case "E10":
      return <E10 ex={ex} {...rest} onMute={onMute} />;
    case "E11":
      return <E11 ex={ex} {...rest} onMute={onMute} />;
    case "E12":
      return <E12 ex={ex} {...rest} />;
    case "E13":
      return <E13 ex={ex} {...rest} />;
    case "E14":
      return <E14 ex={ex} {...rest} />;
    case "E16":
      return <E16 ex={ex} {...rest} />;
    case "E17":
      return <E17 ex={ex} {...rest} />;
    case "E18":
      return <E18 ex={ex} {...rest} />;
    case "E19":
      return <E19 ex={ex} {...rest} />;
    case "E20":
      return <E20 ex={ex} {...rest} />;
  }
}

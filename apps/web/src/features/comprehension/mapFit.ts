import { placeMap } from "./mapLayout";
import type { ModuleOf } from "./moduleContract";

const DRAWING_FRAME_WIDTH = 26;
const FULL_SCALE = 1;
const SMALLEST_READABLE_SCALE = 0.75;

export function mapScale(module: ModuleOf<"map">, availableWidth: number | null) {
  if (availableWidth === null) return FULL_SCALE;
  const scale = Math.min(FULL_SCALE, (availableWidth - DRAWING_FRAME_WIDTH) / placeMap(module).width);
  return scale < SMALLEST_READABLE_SCALE ? null : scale;
}

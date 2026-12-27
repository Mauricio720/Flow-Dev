import { describe, expect, it } from "vitest";
import { layeredMap } from "@/test/comprehensionModules";
import type { ModuleOf } from "./moduleContract";
import { mapScale } from "./mapFit";
import { placeMap } from "./mapLayout";

const map = layeredMap() as ModuleOf<"map">;
const { width } = placeMap(map);

describe("mapScale", () => {
  it("keeps the drawing at full size when it fits or when the width is unknown", () => {
    expect(mapScale(map, width * 2)).toBe(1);
    expect(mapScale(map, null)).toBe(1);
  });

  it("shrinks the drawing so that it is never wider than the panel", () => {
    const panel = width * 0.9;
    const scale = mapScale(map, panel)!;
    expect(scale).toBeLessThan(1);
    expect(width * scale).toBeLessThan(panel);
  });

  it("gives up the drawing when it would be too small to read", () => {
    expect(mapScale(map, width * 0.6)).toBeNull();
  });
});

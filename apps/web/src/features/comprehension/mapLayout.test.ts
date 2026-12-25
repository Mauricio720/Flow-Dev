import { describe, expect, it } from "vitest";
import { placeMap, type Rect } from "./mapLayout";
import type { ModuleOf } from "./moduleContract";

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const inside = (inner: Rect, outer: Rect) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
const pairs = <T>(items: T[]) => items.flatMap((item, index) => items.slice(index + 1).map((other) => [item, other] as const));

const SHAPES = [
  { name: "24 nós em 6 regiões", regionOf: (index: number) => `r${index % 6}`, regions: 6 },
  { name: "24 nós numa região", regionOf: () => "r0", regions: 1 },
  { name: "24 nós sem região", regionOf: () => null, regions: 0 },
  { name: "regiões e nós soltos", regionOf: (index: number) => index < 14 ? `r${index % 3}` : null, regions: 3 },
];

function mapOf(arrangement: "layers" | "hub" | "scopes", shape: typeof SHAPES[number]): ModuleOf<"map"> {
  return {
    id: "m1", questionId: null, title: "Mapa", unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "map", arrangement,
    regions: Array.from({ length: shape.regions }, (_, index) => ({ id: `r${index}`, label: `Região ${index}`, sense: "structure" })),
    nodes: Array.from({ length: 24 }, (_, index) => ({ id: `n${index}`, label: `Nó ${index}`, detail: "Detalhe", sense: "behavior", regionId: shape.regionOf(index), unitIds: ["u1"] })),
    edges: Array.from({ length: 40 }, (_, index) => ({ from: `n${index % 24}`, to: `n${(index * 7 + 1) % 24}`, label: null, conditional: false, unitIds: ["u1"] })),
  };
}

describe("placeMap", () => {
  const cases = (["layers", "hub", "scopes"] as const).flatMap((arrangement) => SHAPES.map((shape) => ({ arrangement, shape, name: shape.name })));

  it.each(cases)("MC V-08c $arrangement com $name não sobrepõe nós e respeita as regiões", ({ arrangement, shape }) => {
    const block = mapOf(arrangement, shape);
    const layout = placeMap(block);
    expect(layout.nodes.map((placed) => placed.node.id).sort()).toEqual(block.nodes.map((node) => node.id).sort());
    expect(pairs(layout.nodes).filter(([a, b]) => overlaps(a, b))).toEqual([]);
    expect(pairs(layout.regions).filter(([a, b]) => overlaps(a, b))).toEqual([]);
    for (const placed of layout.nodes) {
      const region = layout.regions.find((candidate) => candidate.id === placed.node.regionId);
      if (region) expect(inside(placed, region)).toBe(true);
      else expect(layout.regions.filter((candidate) => overlaps(candidate, placed))).toEqual([]);
      expect(inside(placed, { x: 0, y: 0, width: layout.width, height: layout.height })).toBe(true);
    }
    expect(placeMap(mapOf(arrangement, shape))).toEqual(layout);
  });

  it("MC V-08c põe o nó mais ligado no centro do arranjo hub", () => {
    const block = mapOf("hub", SHAPES[2]!);
    block.edges = block.nodes.filter((node) => node.id !== "n7").map((node) => ({ from: "n7", to: node.id, label: null, conditional: false, unitIds: ["u1"] }));
    const layout = placeMap(block);
    const hubNode = layout.nodes.find((placed) => placed.node.id === "n7")!;
    expect(hubNode.x + hubNode.width / 2).toBeCloseTo(layout.width / 2, 0);
    expect(Math.abs(hubNode.y + hubNode.height / 2 - layout.height / 2)).toBeLessThan(hubNode.height);
  });
});

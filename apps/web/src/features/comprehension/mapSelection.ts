import type { ModuleOf } from "./moduleContract";

type Map = ModuleOf<"map">;
export type Selection = { kind: "node"; id: string } | { kind: "edge"; index: number } | null;
export type Emphasis = "idle" | "selected" | "linked" | "dimmed";

export function selectedEdges(module: Map, selection: Selection) {
  if (!selection) return new Set<number>();
  if (selection.kind === "edge") return new Set([selection.index]);
  return new Set(module.edges.flatMap((edge, index) => edge.from === selection.id || edge.to === selection.id ? [index] : []));
}

export function nodeEmphasis(module: Map, selection: Selection, id: string): Emphasis {
  if (!selection) return "idle";
  if (selection.kind === "node" && selection.id === id) return "selected";
  const edges = selectedEdges(module, selection);
  return module.edges.some((edge, index) => edges.has(index) && (edge.from === id || edge.to === id)) ? "linked" : "dimmed";
}

export const nodeLabel = (module: Map, id: string) => module.nodes.find((node) => node.id === id)?.label ?? id;

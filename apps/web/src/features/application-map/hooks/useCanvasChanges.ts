"use client";

import type { EdgeChangeset, NodeChangeset } from "@xyflow/react";
import type { FigureNode } from "../flowAdapter";
import { lineSelection, type LineEdge } from "../flowEdges";
import type { MapSelection } from "../mapContract";

type Select = (next: MapSelection | ((current: MapSelection) => MapSelection)) => void;

export function selectFigures(changes: NodeChangeset<FigureNode>, select: Select) {
  const changed = changes.getByType("select");
  const chosen = changed.find((change) => change.selected);
  if (chosen) return select({ kind: "entity", id: chosen.id });
  const released = new Set(changed.map((change) => change.id));
  if (released.size) select((current) => (current?.kind === "entity" && released.has(current.id) ? null : current));
}

export function selectLines(changes: EdgeChangeset<LineEdge>, edges: LineEdge[], select: Select) {
  const changed = changes.getByType("select");
  const chosen = edges.find((edge) => changed.some((change) => change.selected && change.id === edge.id));
  if (chosen?.data) return select(lineSelection(chosen.data.line));
  const released = edges.filter((edge) => edge.selected && changed.some((change) => change.id === edge.id));
  if (released.length) select((current) => (current?.kind === "entity" ? current : null));
}

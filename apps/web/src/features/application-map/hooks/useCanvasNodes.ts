"use client";

import { useState } from "react";
import type { NodeChangeset } from "@xyflow/react";
import type { FigureNode } from "../flowAdapter";

function keepMeasures(next: FigureNode[], previous: FigureNode[]) {
  const measured = new Map(previous.map((node) => [node.id, node.measured]));
  return next.map((node) => ({ ...node, measured: measured.get(node.id) }));
}

export function useCanvasNodes(source: FigureNode[], held: boolean) {
  const [state, setState] = useState({ source, nodes: source });
  if (!held && state.source !== source) setState({ source, nodes: keepMeasures(source, state.nodes) });
  const applyChanges = (changes: NodeChangeset<FigureNode>) => setState((current) => ({ ...current, nodes: changes.applyTo(current.nodes) }));
  return { nodes: state.nodes, applyChanges };
}

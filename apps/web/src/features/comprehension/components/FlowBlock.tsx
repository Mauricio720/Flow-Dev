"use client";

import { useState } from "react";
import type { EvidenceAccess, FlowBlockData } from "../experienceContract";
import { FLOW_HINT, FLOW_STEPS_LABEL } from "../experienceCopy";
import { flowLayout, type PlacedNode } from "../flowLayout";
import { FLOW_NODE_HEIGHT, FLOW_ROW_HEIGHT, FlowConnectors } from "./FlowConnectors";
import { FlowStepDetail } from "./FlowStepDetail";

type StepProps = { placed: PlacedNode; selected: boolean; onSelect: () => void };

function FlowStep({ placed, selected, onSelect }: StepProps) {
  return (
    <li className="flex min-w-0 flex-1 justify-center px-1">
      <button type="button" aria-pressed={selected} onClick={onSelect} style={{ height: FLOW_NODE_HEIGHT }} className="relative line-clamp-2 w-full max-w-56 rounded-md border border-line bg-raised px-3 text-sm text-ink-2 hover:border-ink-3 aria-pressed:border-2 aria-pressed:border-ink aria-pressed:font-semibold aria-pressed:text-ink">
        {placed.node.label}
      </button>
    </li>
  );
}

export function FlowBlock({ block, access }: { block: FlowBlockData; access: EvidenceAccess }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rows = flowLayout(block.nodes, block.edges);
  const selected = block.nodes.find((node) => node.id === selectedId);
  return (
    <div className="space-y-4 rounded-xl border border-line bg-surface p-4">
      <ol aria-label={FLOW_STEPS_LABEL} className="relative">
        <FlowConnectors placed={rows.flat()} edges={block.edges} />
        {rows.map((row) => (
          <li key={row[0]!.level} style={{ height: FLOW_ROW_HEIGHT }} className="relative">
            <ul className="flex">{row.map((placed) => <FlowStep key={placed.node.id} placed={placed} selected={placed.node.id === selectedId} onSelect={() => setSelectedId(placed.node.id)} />)}</ul>
          </li>
        ))}
      </ol>
      <div aria-live="polite" className="border-t border-line pt-3">
        {selected ? <FlowStepDetail block={block} node={selected} access={access} /> : <p className="text-sm text-ink-3">{FLOW_HINT}</p>}
      </div>
    </div>
  );
}

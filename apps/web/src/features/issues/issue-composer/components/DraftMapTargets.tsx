"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import { findItem, itemName } from "@/features/application-map/mapNames";
import { MapTargetRow } from "../../map-targets/MapTargetRow";
import { MapTargetPicker, type NewTarget } from "../../map-targets/MapTargetPicker";
import { NO_TARGETS, PROPOSAL_LABEL, REMOVED_FROM_MAP, TARGET_LIMIT_REACHED, TARGETS_LABEL } from "../../map-targets/targetCopy";
import { MAX_TARGETS, linkedTargets, targetKey, type LinkedTarget, type MapTarget, type ProposedTarget, type TargetPatch } from "../../map-targets/targetModel";
import type { ProjectMap } from "../../map-targets/useProjectMap";
import { DraftField } from "./DraftField";

export type DraftTargetsContext = { projectMap: ProjectMap; pickerFocus?: boolean; onPickerFocused?: () => void; renderProposal?: (proposal: ProposedTarget) => ReactNode };

type Props = { targets: MapTarget[]; title: string; error?: string; context?: DraftTargetsContext; onChange?: (targets: MapTarget[]) => void };
type RowProps = { target: LinkedTarget; all: MapTarget[]; context?: DraftTargetsContext; onChange?: (targets: MapTarget[]) => void };

function TargetItem({ target, all, context, onChange }: RowProps) {
  const map = context?.projectMap.map ?? null;
  const found = map ? findItem(map, target.itemId) : null;
  const removed = found !== null && !found.entity && !found.connection;
  const name = map ? itemName(map, target.itemId, target.name) : target.name;
  const patch = (change: TargetPatch) => onChange?.(all.map((item) => (targetKey(item) === targetKey(target) ? { ...target, ...change } : item)));
  const remove = () => onChange?.(all.filter((item) => targetKey(item) !== targetKey(target)));
  return (
    <MapTargetRow target={{ ...target, name }} onChange={onChange ? patch : undefined} onRemove={onChange ? remove : undefined}>
      {removed && <p className="text-xs text-state-error-ink">{REMOVED_FROM_MAP}</p>}
    </MapTargetRow>
  );
}

function PlainProposal({ proposal }: { proposal: ProposedTarget }) {
  return <p className="rounded-md border border-dashed border-line px-3 py-2.5 text-sm [overflow-wrap:anywhere]"><span className="font-medium">{PROPOSAL_LABEL} {proposal.name}</span> <span className="text-ink-2">{proposal.intent}</span></p>;
}

function useRequestedFocus(context: DraftTargetsContext) {
  const root = useRef<HTMLDivElement>(null);
  const focus = useEffectEvent(() => {
    root.current?.querySelector<HTMLElement>("input, button")?.focus();
    context.onPickerFocused?.();
  });
  const requested = Boolean(context.pickerFocus && context.projectMap.map);
  useEffect(() => {
    if (requested) focus();
  }, [requested]);
  return root;
}

function AddTarget({ targets, title, context, onChange }: Required<Pick<Props, "targets" | "title" | "context" | "onChange">>) {
  const root = useRequestedFocus(context);
  if (targets.length >= MAX_TARGETS) return <p className="text-xs text-ink-3">{TARGET_LIMIT_REACHED}</p>;
  const add = (target: NewTarget) => onChange([...targets, { ...target, baseRevision: 0 }]);
  return <div ref={root}><MapTargetPicker projectMap={context.projectMap} chosen={linkedTargets(targets)} defaultIntent={title} onAdd={add} /></div>;
}

export function DraftMapTargets({ targets, title, error, context, onChange }: Props) {
  const linked = linkedTargets(targets);
  const proposals = targets.filter((target): target is ProposedTarget => target.kind === "new_entity");
  return (
    <DraftField label={TARGETS_LABEL} error={error}>
      <div className="space-y-2">
        {!targets.length && <p className="text-sm text-ink-3">{NO_TARGETS}</p>}
        {linked.length > 0 && <ul className="space-y-2">{linked.map((target) => <TargetItem key={targetKey(target)} target={target} all={targets} context={context} onChange={onChange} />)}</ul>}
        {proposals.map((proposal) => <div key={proposal.proposalId}>{context?.renderProposal ? context.renderProposal(proposal) : <PlainProposal proposal={proposal} />}</div>)}
        {onChange && context && <AddTarget targets={targets} title={title} context={context} onChange={onChange} />}
      </div>
    </DraftField>
  );
}

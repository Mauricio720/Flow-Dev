"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MapSearchResult } from "./searchMapItems";
import { OperationChoice } from "./OperationChoice";
import { ADD_TARGET, CANCEL, INTENT_LABEL, OPERATION_GROUP } from "./targetCopy";
import { MAX_INTENT, initialOperation, type MapOperation, type TargetKind } from "./targetModel";

export type NewTarget = { kind: TargetKind; itemId: string; name: string; type: string; operation: MapOperation; intent: string };

type Props = { result: MapSearchResult; defaultIntent: string; busy: boolean; onConfirm: (target: NewTarget) => void; onCancel: () => void };

export function MapTargetConfirmation({ result, defaultIntent, busy, onConfirm, onCancel }: Props) {
  const id = useId();
  const [operation, setOperation] = useState(() => initialOperation(result.state));
  const [intent, setIntent] = useState(() => [...defaultIntent].slice(0, MAX_INTENT).join(""));
  function submit(event: FormEvent) {
    event.preventDefault();
    if (intent.trim()) onConfirm({ kind: result.kind, itemId: result.itemId, name: result.name, type: result.type, operation, intent });
  }
  return (
    <form aria-label={`${ADD_TARGET}: ${result.name}`} onSubmit={submit} className="space-y-2 rounded-md border border-line bg-surface px-3 py-2.5">
      <p className="text-sm font-medium [overflow-wrap:anywhere]">{result.name} <span className="text-xs font-normal text-ink-3">{result.typeLabel} · {result.path}</span></p>
      <OperationChoice label={OPERATION_GROUP} value={operation} onChange={setOperation} />
      <label htmlFor={id} className="block text-xs text-ink-3">{INTENT_LABEL}</label>
      <Input id={id} autoFocus required value={intent} maxLength={MAX_INTENT} onChange={(event) => setIntent(event.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={busy || !intent.trim()}>{ADD_TARGET}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>{CANCEL}</Button>
      </div>
    </form>
  );
}

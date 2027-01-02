"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { useMapReconciliation, type MapReconciliationState } from "../hooks/useMapReconciliation";
import type { MapReconciliationView } from "../mapReconciliationClient";
import { MAP_LOAD_FAILED, MAP_NOTES_TITLE, MAP_RETRY, MAP_SECTION_TITLE, MAP_STATE_TEXT, mapChangesText } from "../mapReconciliationCopy";
import type { TerminalScope } from "../terminalContract";
import { MapProposalCard } from "./MapProposalCard";
import { MapReconciliationConclude } from "./MapReconciliationConclude";
import { MapReconciliationFailure } from "./MapReconciliationFailure";

function Notes({ notes }: { notes: string[] }) {
  if (!notes.length) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-medium text-ink">{MAP_NOTES_TITLE}</h3>
      <ul className="list-disc pl-5 text-sm text-ink-2">{notes.map((note, index) => <li key={index} className="break-words">{note}</li>)}</ul>
    </div>
  );
}

function Body({ data, map }: { data: MapReconciliationView; map: MapReconciliationState }) {
  const { reconciliation, situation, targets } = data;
  const concluded = reconciliation?.state === "concluded";
  const editable = data.canDecide && !concluded;
  return (
    <>
      {concluded && <p className="text-sm text-ink-2">{mapChangesText((reconciliation.revisionTo ?? reconciliation.revisionFrom) - reconciliation.revisionFrom)}</p>}
      {situation.state === "failed" && <MapReconciliationFailure reason={situation.reason ?? null} canDecide={editable} busy={map.busy} onRetry={() => void map.retry()} />}
      <ul className="space-y-3">{targets.map((target) => <MapProposalCard key={target.linkId} target={target} map={map} editable={editable} />)}</ul>
      <Notes notes={data.notes} />
      {editable && reconciliation && <MapReconciliationConclude targets={targets} busy={map.busy} onConclude={() => void map.conclude(reconciliation.version)} />}
    </>
  );
}

export function MapReconciliationSection({ scope, onSettled }: { scope: TerminalScope; onSettled: () => Promise<void> }) {
  const id = useId();
  const map = useMapReconciliation(scope, { onSettled });
  const { data, failed, message } = map;
  if (!failed && (!data || data.situation.state === "not_required")) return null;
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-[15px] font-semibold text-ink">{MAP_SECTION_TITLE}</h2>
      <p role="status" className="text-sm text-ink-2">{data && data.situation.state !== "not_required" ? MAP_STATE_TEXT[data.situation.state] : ""}</p>
      {failed && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">{MAP_LOAD_FAILED}</p>
          <Button type="button" size="sm" variant="outline" onClick={() => void map.reload()}>{MAP_RETRY}</Button>
        </div>
      )}
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
      {data && <Body data={data} map={map} />}
    </section>
  );
}

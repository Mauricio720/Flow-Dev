"use client";

import { useEffect } from "react";
import { useArtifactViewer } from "../hooks/useArtifactViewer";
import type { SpecItem } from "../taskSetContract";
import { SPECS_LIST_LABEL, SPEC_STAGE_LABEL } from "../taskSetCopy";
import type { TerminalScope } from "../terminalContract";
import { ArtifactViewer } from "./ArtifactViewer";
import { DocumentReading } from "./DocumentReading";

type Props = { scope: TerminalScope; specs: SpecItem[] };

function SpecPicker({ specs, openId, onOpen }: { specs: SpecItem[]; openId: string | null; onOpen: (artifactId: string) => void }) {
  if (specs.length < 2) return null;
  return (
    <ul aria-label={SPECS_LIST_LABEL} className="flex flex-wrap gap-2">
      {specs.map((spec) => <li key={spec.artifactId}><button type="button" aria-pressed={spec.artifactId === openId} onClick={() => onOpen(spec.artifactId)} className="rounded-md border border-line px-3 py-1.5 font-mono text-xs text-ink-2 hover:bg-ink/5 aria-pressed:bg-raised aria-pressed:text-ink aria-pressed:ring-1 aria-pressed:ring-line">{spec.path}</button></li>)}
    </ul>
  );
}

export function SpecStage({ scope, specs }: Props) {
  const viewer = useArtifactViewer(scope);
  const { open, artifactId } = viewer;
  const latest = specs[0] ?? null;
  const opened = specs.find((spec) => spec.artifactId === artifactId);
  useEffect(() => {
    if (latest && artifactId === null) void open(latest.artifactId);
  }, [latest, artifactId, open]);
  return (
    <section aria-label={SPEC_STAGE_LABEL} className="space-y-4">
      <SpecPicker specs={specs} openId={artifactId} onOpen={(id) => void open(id)} />
      {opened ? (
        <DocumentReading projectId={scope.projectId} document={{ kind: "spec", taskId: scope.taskId, id: opened.artifactId }} version={opened.updatedAt}>
          <ArtifactViewer viewer={viewer} closable={false} />
        </DocumentReading>
      ) : null}
    </section>
  );
}

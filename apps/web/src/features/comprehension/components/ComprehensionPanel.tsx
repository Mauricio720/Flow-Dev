"use client";

import { useEffect, useEffectEvent } from "react";
import { Button } from "@/components/ui/button";
import { LOADING, RELOAD } from "../comprehensionCopy";
import type { ComprehensionView } from "../comprehensionModel";
import { useComprehension } from "../hooks/useComprehension";
import { ComprehensionActions } from "./ComprehensionActions";
import { ExperiencePanel } from "./ExperiencePanel";
import { UnreadReferences } from "./limits/UnreadReferences";
import { RelationList, type RenderRelation } from "./RelationList";
import { SourceFiles } from "./SourceFiles";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export type ComprehensionPanelProps = { projectId: string; sourceType: string; sourceRef: string; initial?: ComprehensionView | null; renderRelation?: RenderRelation; onSourceMissing?: () => void; onStateChange?: (state: ComprehensionView["state"]) => void };

const SOURCE_MISSING = "source_missing";

export function ComprehensionPanel({ projectId, sourceType, sourceRef, initial = null, renderRelation, onSourceMissing, onStateChange }: ComprehensionPanelProps) {
  const { view, failure, busy, reload, generate, cancel, redoIllustration } = useComprehension({ projectId, sourceType, ref: sourceRef }, initial);
  const leaveWhenMissing = useEffectEvent(() => onSourceMissing?.());
  useEffect(() => { if (failure?.reason === SOURCE_MISSING) leaveWhenMissing(); }, [failure]);
  const state = view?.state;
  const announceState = useEffectEvent((next: ComprehensionView["state"]) => onStateChange?.(next));
  useEffect(() => { if (state) announceState(state); }, [state, sourceRef]);
  const alert = failure ? <p role="alert" className="text-sm text-destructive">{failure.message}</p> : null;
  if (!view) return failure ? <div className="space-y-2">{alert}<Button type="button" variant="outline" onClick={() => void reload()}>{RELOAD}</Button></div> : <LoadingSkeleton label={LOADING} shape="document" />;
  const { experience, source } = view;
  return (
    <div className="space-y-6">
      {alert}
      <ComprehensionActions view={view} busy={busy} onGenerate={() => void generate()} onCancel={(requestId) => void cancel(requestId)} />
      {experience ? <ExperiencePanel experience={experience} source={source} onRedoIllustration={(key) => void redoIllustration(experience.id, key)} /> : null}
      <div className="max-w-3xl space-y-6">
        {experience?.content ? null : <UnreadReferences unread={source.unread} />}
        <RelationList relations={source.relations} renderRelation={renderRelation} />
        <SourceFiles key={sourceRef} files={source.files} open={!experience?.content} />
      </div>
    </div>
  );
}

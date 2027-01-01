"use client";

import { useState } from "react";
import { createRequestKeys } from "@/lib/tasks/requestKeys";
import { fieldErrorsOf, taskFailure } from "@/lib/tasks/taskFailure";
import { trpc } from "@/lib/trpc/client";
import type { ProposedTarget } from "../../map-targets/targetModel";
import type { TaskFailure, TaskRevision } from "../contract";
import { failureMessage } from "../taskCopy";
import type { ActionContext } from "./actionContext";
import type { DraftEditor } from "./useDraftEditor";
import type { TaskActions } from "./useTaskActions";

export type EntityProposalInput = { proposal: ProposedTarget; revision: TaskRevision; editor: DraftEditor; actions: TaskActions; context: ActionContext };

const REFUSED_REASON = "map_entity_refused";

function refusalMessage(failure: TaskFailure, mapReason: string | undefined) {
  if (failure.reason === REFUSED_REASON && mapReason) return `${failureMessage(failure)} ${mapReason}`;
  return failureMessage(failure);
}

function useAcceptance({ proposal, revision, context }: EntityProposalInput) {
  const [keys] = useState(createRequestKeys);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  async function accept() {
    const task = context.task;
    if (!task) return;
    setBusy(true);
    setFailure(null);
    try {
      await trpc.tasks.acceptMapEntity.mutate({ projectId: context.projectId, taskId: task.id, requestKey: keys.keyFor(`${task.version}:${proposal.proposalId}`), expectedVersion: task.version, baseRevisionId: revision.id, proposalId: proposal.proposalId });
      keys.release();
      await context.onChanged();
    } catch (error) {
      const rejected = taskFailure(error);
      context.onFailure(rejected);
      setFailure(refusalMessage(rejected, fieldErrorsOf(error).reason));
    }
    setBusy(false);
  }
  return { accept, busy, failure };
}

export function useEntityProposal(input: EntityProposalInput) {
  const { proposal, editor, actions } = input;
  const acceptance = useAcceptance(input);
  function refuse() {
    const mapTargets = editor.draft.mapTargets.filter((target) => target.kind !== "new_entity" || target.proposalId !== proposal.proposalId);
    if (editor.dirty) return editor.change("mapTargets", mapTargets);
    void actions.save({ ...editor.draft, mapTargets }, editor.baseRevisionId);
  }
  return { ...acceptance, refuse, busy: acceptance.busy || actions.saveState.status === "saving" };
}

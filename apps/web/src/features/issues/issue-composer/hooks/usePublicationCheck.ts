"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/client";
import { createRequestKeys } from "@/lib/tasks/requestKeys";
import { taskFailure } from "@/lib/tasks/taskFailure";
import { failureMessage } from "../taskCopy";
import type { ActionContext } from "./actionContext";

const UNCERTAIN_STATUS = "publication_uncertain";
const STILL_UNCERTAIN = "A Issue ainda não apareceu no GitHub. Espere dois minutos desde o envio e verifique de novo.";

export type PublicationCheck = { checking: boolean; note: string | null; run: () => void };

export function usePublicationCheck(context: ActionContext): PublicationCheck {
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [keys] = useState(createRequestKeys);
  async function reconcile() {
    const task = context.task;
    if (!task) return;
    const result = await trpc.tasks.reconcilePublication.mutate({ projectId: context.projectId, taskId: task.id, expectedVersion: task.version, requestKey: keys.keyFor(`${task.id}:${task.version}`) });
    keys.release();
    setNote(result.status === UNCERTAIN_STATUS ? STILL_UNCERTAIN : null);
  }
  function fail(error: unknown) {
    const failure = taskFailure(error);
    context.onFailure(failure);
    setNote(failureMessage(failure));
  }
  async function run() {
    setChecking(true);
    await reconcile().catch(fail);
    await context.onChanged();
    setChecking(false);
  }
  return { checking, note, run: () => void run() };
}

"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { RouterOutputs } from "@flow-dev/api";
import { taskFailure } from "@/lib/tasks/taskFailure";
import { trpc } from "@/lib/trpc/client";
import type { MapOperation, TargetKind } from "../../map-targets/targetModel";
import { linkFailureMessage } from "../mapLinksCopy";

type Links = RouterOutputs["mapLinks"]["byTask"];
export type WorkMapLink = Links["items"][number];
type Change = { operation: MapOperation; intent: string };
export type NewLink = Change & { kind: TargetKind; itemId: string };

function useLinkRead(projectId: string, taskId: string) {
  const [read, setRead] = useState<{ data: Links | null; failed: boolean }>({ data: null, failed: false });
  const reload = useCallback(() => trpc.mapLinks.byTask.query({ projectId, taskId }).then(
    (data) => setRead({ data, failed: false }),
    () => setRead((known) => ({ data: known.data, failed: true })),
  ), [projectId, taskId]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { ...read, reload };
}

export function useWorkMapLinks(projectId: string, taskId: string) {
  const read = useLinkRead(projectId, taskId);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  async function run(command: () => Promise<unknown>) {
    setBusy(true);
    setMessage(null);
    const saved = await command().then(() => true, (error) => {
      setMessage(linkFailureMessage(taskFailure(error).reason));
      return false;
    });
    await read.reload();
    setBusy(false);
    return saved;
  }
  const add = ({ kind, itemId, operation, intent }: NewLink) => run(() => trpc.mapLinks.add.mutate({ projectId, taskId, kind, itemId, operation, intent }));
  const update = (link: WorkMapLink, change: Change) => run(() => trpc.mapLinks.update.mutate({ projectId, taskId, linkId: link.id, version: link.version, ...change }));
  const remove = (link: WorkMapLink) => run(() => trpc.mapLinks.remove.mutate({ projectId, taskId, linkId: link.id, version: link.version }));
  return { ...read, busy, message, add, update, remove };
}

export type WorkMapLinksState = ReturnType<typeof useWorkMapLinks>;
export const WorkMapLinksContext = createContext<WorkMapLinksState | null>(null);
export const useWorkMapLinksContext = () => useContext(WorkMapLinksContext);

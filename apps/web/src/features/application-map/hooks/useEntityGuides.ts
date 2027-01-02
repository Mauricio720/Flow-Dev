"use client";

import { useCallback, useEffect, useState } from "react";
import type { RouterOutputs } from "@flow-dev/api";
import { trpc } from "@/lib/trpc/client";
import { GUIDE_ADD_FAILED, GUIDE_REMOVE_FAILED, guideLinked, guideUnlinked } from "../components/inspector/inspectorCopy";

type Guides = RouterOutputs["mapGuides"]["byEntity"];
export type EntityGuide = Guides["items"][number];
export type GuideOption = Extract<RouterOutputs["mapGuides"]["options"], { kind: "ready" }>["items"][number];
type Notice = { failed: boolean; text: string } | null;

function useGuideRead(projectId: string, entityId: string) {
  const [read, setRead] = useState<{ data: Guides | null; failed: boolean }>({ data: null, failed: false });
  const reload = useCallback(() => trpc.mapGuides.byEntity.query({ projectId, entityId }).then(
    (data) => setRead({ data, failed: false }),
    () => setRead((known) => ({ data: known.data, failed: true })),
  ), [projectId, entityId]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { ...read, reload };
}

export function useEntityGuides(projectId: string, entityId: string) {
  const read = useGuideRead(projectId, entityId);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  async function run(command: () => Promise<unknown>, done: string, refused: string) {
    setBusy(true);
    setNotice(null);
    await command().then(() => setNotice({ failed: false, text: done }), () => setNotice({ failed: true, text: refused }));
    await read.reload();
    setBusy(false);
  }
  const add = (option: GuideOption) => run(() => trpc.mapGuides.add.mutate({ projectId, entityId, kind: option.kind, path: option.path }), guideLinked(option.name), GUIDE_ADD_FAILED);
  const remove = (guide: EntityGuide) => run(() => trpc.mapGuides.remove.mutate({ projectId, guideId: guide.id }), guideUnlinked(guide.name), GUIDE_REMOVE_FAILED);
  return { ...read, busy, notice, add, remove };
}

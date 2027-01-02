"use client";

import { useCallback, useEffect, useState } from "react";
import type { RouterOutputs } from "@flow-dev/api";
import { trpc } from "@/lib/trpc/client";

export type MapContextVersion = RouterOutputs["mapContext"]["byTask"]["versions"][number];

export function useWorkMapContext(projectId: string, taskId: string) {
  const [read, setRead] = useState<{ versions: MapContextVersion[] | null; failed: boolean }>({ versions: null, failed: false });
  const reload = useCallback(() => trpc.mapContext.byTask.query({ projectId, taskId }).then(
    ({ versions }) => setRead({ versions, failed: false }),
    () => setRead((known) => ({ versions: known.versions, failed: true })),
  ), [projectId, taskId]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { ...read, reload };
}

export function useMapContextText(projectId: string, taskId: string, number: number) {
  const [text, setText] = useState<{ open: boolean; content: string | null; failed: boolean }>({ open: false, content: null, failed: false });
  async function toggle() {
    if (text.open) return setText({ ...text, open: false });
    setText({ open: true, content: text.content, failed: false });
    await trpc.mapContext.content.query({ projectId, taskId, number }).then(
      ({ content }) => setText({ open: true, content, failed: false }),
      () => setText({ open: true, content: null, failed: true }),
    );
  }
  return { ...text, toggle };
}

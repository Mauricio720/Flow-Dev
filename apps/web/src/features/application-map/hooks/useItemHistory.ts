"use client";

import { useEffect, useState } from "react";
import { mapClient } from "../mapClient";
import type { MapRevision } from "../mapContract";

type History = { itemId: string; items: MapRevision[]; nextCursor: number | null; failed: boolean };

export function useItemHistory(projectId: string, itemId: string, revision: number) {
  const [history, setHistory] = useState<History | null>(null);
  useEffect(() => {
    let current = true;
    mapClient.history(projectId, itemId)
      .then(({ items, nextCursor }) => { if (current) setHistory({ itemId, items, nextCursor, failed: false }); })
      .catch(() => { if (current) setHistory({ itemId, items: [], nextCursor: null, failed: true }); });
    return () => { current = false; };
  }, [projectId, itemId, revision]);
  const shown = history?.itemId === itemId ? history : null;
  async function loadMore() {
    if (!shown?.nextCursor) return;
    try {
      const page = await mapClient.history(projectId, itemId, shown.nextCursor);
      setHistory({ itemId, items: [...shown.items, ...page.items], nextCursor: page.nextCursor, failed: false });
    } catch {
      setHistory({ ...shown, failed: true });
    }
  }
  return { history: shown, loadMore };
}

"use client";

import { useEffect, useState } from "react";
import type { RouterOutputs } from "@flow-dev/api";
import { trpc } from "@/lib/trpc/client";
import type { MapItemKind } from "../mapContract";

export type ItemIssue = RouterOutputs["mapLinks"]["byItem"]["items"][number];
type Issues = { items: ItemIssue[]; nextCursor: string | null; failed: boolean };

async function readIssues(projectId: string, kind: MapItemKind, itemId: string, cursor?: string) {
  return trpc.mapLinks.byItem.query({ projectId, kind, itemId, cursor });
}

export function useItemIssues(projectId: string, kind: MapItemKind, itemId: string) {
  const [issues, setIssues] = useState<Issues | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    void readIssues(projectId, kind, itemId).then(
      (page) => { if (current) setIssues({ items: page.items, nextCursor: page.nextCursor, failed: false }); },
      () => { if (current) setIssues({ items: [], nextCursor: null, failed: true }); },
    );
    return () => { current = false; };
  }, [projectId, kind, itemId, attempt]);
  async function loadMore() {
    if (!issues?.nextCursor) return;
    try {
      const page = await readIssues(projectId, kind, itemId, issues.nextCursor);
      setIssues({ items: [...issues.items, ...page.items], nextCursor: page.nextCursor, failed: false });
    } catch {
      setIssues({ ...issues, failed: true });
    }
  }
  function retry() {
    if (issues?.nextCursor) return void loadMore();
    setIssues(null);
    setAttempt((known) => known + 1);
  }
  return { issues, loadMore, retry };
}

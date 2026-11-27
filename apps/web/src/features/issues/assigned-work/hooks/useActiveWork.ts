"use client";

import { useReducer, useRef } from "react";
import { usePolling } from "@/hooks/usePolling";
import { taskFailure } from "@/lib/tasks/taskFailure";
import { trpc } from "@/lib/trpc/client";
import { ACTIVE_POLL_INTERVAL_MS, refreshLimit } from "../activeRefresh";
import { activeReducer, initialActiveState } from "../activeState";
import type { ActiveFilter, ActiveLoad } from "../contract";

export function useActiveWork(projectId: string, initial: ActiveLoad) {
  const [state, dispatch] = useReducer(activeReducer, initial, initialActiveState);
  const latest = useRef(0);
  async function load(filter: ActiveFilter, cursor?: string) {
    const attempt = ++latest.current;
    dispatch({ type: "requested", filter });
    try {
      const page = await trpc.assignedIssues.active.query({ projectId, filter, cursor });
      if (attempt === latest.current) dispatch({ type: "loaded", filter, page, replace: cursor === undefined });
    } catch (error) {
      if (attempt === latest.current) dispatch({ type: "failed", failure: taskFailure(error) });
    }
  }
  async function refresh() {
    if (state.busy) return;
    const { filter } = state;
    const attempt = latest.current;
    try {
      const page = await trpc.assignedIssues.active.query({ projectId, filter, limit: refreshLimit(state.items.length) });
      if (attempt === latest.current) dispatch({ type: "refreshed", filter, page });
    } catch {
      return;
    }
  }
  usePolling(() => void refresh(), ACTIVE_POLL_INTERVAL_MS);
  return { ...state, select: (filter: ActiveFilter) => load(filter), refresh, loadMore: () => load(state.filter, state.nextCursor ?? undefined) };
}

export type ActiveWorkList = ReturnType<typeof useActiveWork>;

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchPublication, fetchPublicationAgents } from "../publicationClient";
import type { PublicationStageView } from "../publicationContract";
import { PUBLICATION_LOAD_FAILED } from "../publicationCopy";
import { isPublishing } from "../publicationModel";
import type { AgentOption, TerminalScope } from "../terminalContract";
import { usePublicationActions } from "./usePublicationActions";
import { usePublicationPolling } from "./usePublicationPolling";

type Options = { enabled: boolean; reader: boolean; refresh: () => Promise<void> };

function useAgents(scope: TerminalScope, wanted: boolean) {
  const [agents, setAgents] = useState<AgentOption[]>([]);
  useEffect(() => {
    if (!wanted) return;
    let active = true;
    fetchPublicationAgents(scope).then((loaded) => { if (active) setAgents(loaded); }, () => undefined);
    return () => { active = false; };
  }, [scope, wanted]);
  return agents;
}

export function usePublicationStage({ projectId, taskId }: TerminalScope, { enabled, reader, refresh }: Options) {
  const scope = useMemo(() => ({ projectId, taskId }), [projectId, taskId]);
  const [view, setView] = useState<PublicationStageView | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [branchWarning, setBranchWarning] = useState<string | null>(null);
  const read = useCallback(async () => {
    try {
      setView(await fetchPublication(scope));
      setBranchWarning(null);
      setFailure(null);
    } catch {
      setFailure(PUBLICATION_LOAD_FAILED);
    }
  }, [scope]);
  useEffect(() => {
    if (!enabled) return;
    const load = async () => { await read(); };
    void load();
  }, [enabled, read]);
  usePublicationPolling(enabled && isPublishing(view), read);
  const removed = useCallback((stage: PublicationStageView, warning: string | null) => { setView(stage); setBranchWarning(warning); }, []);
  const actions = usePublicationActions(scope, { read, refresh, removed });
  const agents = useAgents(scope, enabled && !reader);
  return { view, failure, branchWarning, agents, read, ...actions };
}

export type PublicationStageState = ReturnType<typeof usePublicationStage>;

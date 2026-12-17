"use client";

import { useEffect, useState } from "react";
import { fetchPublicationAgents } from "../publicationClient";
import type { AgentOption, TerminalScope } from "../terminalContract";

export function useAgentCatalog({ projectId, taskId }: TerminalScope, wanted: boolean) {
  const [agents, setAgents] = useState<AgentOption[]>([]);
  useEffect(() => {
    if (!wanted) return;
    let active = true;
    fetchPublicationAgents({ projectId, taskId }).then((loaded) => { if (active) setAgents(loaded); }, () => undefined);
    return () => { active = false; };
  }, [projectId, taskId, wanted]);
  return agents;
}

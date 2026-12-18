"use client";

import { useEffect, useRef, useState } from "react";
import { decideRouteSwitch } from "../sessionClient";
import type { RouteSwitchChoice, RouteSwitchDecision, SessionScope } from "../sessionContract";
import { fetchTerminalPreflight } from "../terminalClient";
import type { AgentChoice, AgentOption, ReviewerChoice } from "../terminalContract";
import { failureMessage } from "./useSessionActions";

type DecisionFailure = { proposalId: string; message: string };
type DecisionExtra = { choice?: RouteSwitchChoice; reviewer?: ReviewerChoice };
type Options = { scope: SessionScope; onSettled: () => void; sessionChoice: AgentChoice | null; needsCatalog: boolean };

function useDecisionKeys() {
  const keys = useRef(new Map<string, string>());
  return (proposalId: string, decision: RouteSwitchDecision) => {
    const slot = `${proposalId}:${decision}`;
    const known = keys.current.get(slot);
    if (known) return known;
    const created = crypto.randomUUID();
    keys.current.set(slot, created);
    return created;
  };
}

function useSwitchCatalog({ projectId, taskId }: SessionScope, needed: boolean) {
  const [agents, setAgents] = useState<AgentOption[] | null>(null);
  useEffect(() => {
    if (!needed) return;
    let active = true;
    fetchTerminalPreflight({ projectId, taskId }).then((preflight) => { if (active) setAgents(preflight?.agents ?? null); }, () => undefined);
    return () => { active = false; };
  }, [projectId, taskId, needed]);
  return agents;
}

function definedOnly({ choice, reviewer }: DecisionExtra): DecisionExtra {
  return { ...(choice ? { choice } : {}), ...(reviewer ? { reviewer } : {}) };
}

export function useRouteSwitchDecision({ scope, onSettled, sessionChoice, needsCatalog }: Options) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [failure, setFailure] = useState<DecisionFailure | null>(null);
  const keyFor = useDecisionKeys();
  const agents = useSwitchCatalog(scope, needsCatalog);
  async function decide(proposalId: string, decision: RouteSwitchDecision, extra: DecisionExtra = {}) {
    setPendingId(proposalId);
    setFailure(null);
    try {
      await decideRouteSwitch(scope, { proposalId, decision, ...(decision === "confirm" ? definedOnly(extra) : {}), requestKey: keyFor(proposalId, decision) });
    } catch (error) {
      setFailure({ proposalId, message: failureMessage(error) });
    } finally {
      setPendingId(null);
      onSettled();
    }
  }
  const errorFor = (proposalId: string) => (failure?.proposalId === proposalId ? failure.message : null);
  return { pendingId, errorFor, decide, agents, sessionChoice };
}

export type RouteSwitchDecisionState = ReturnType<typeof useRouteSwitchDecision>;

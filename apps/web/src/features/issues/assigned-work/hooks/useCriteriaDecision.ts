"use client";

import { useRef, useState } from "react";
import { decideCriteria } from "../sessionClient";
import type { CriteriaDecisionInput, CriteriaView, SessionScope } from "../sessionContract";
import { failureMessage } from "./useSessionActions";

type CriteriaDecision = CriteriaDecisionInput["decision"];
type DecisionFailure = { criteriaId: string; message: string };

function useDecisionKeys() {
  const keys = useRef(new Map<string, string>());
  return (criteria: CriteriaView, decision: CriteriaDecision) => {
    const slot = `${criteria.id}:${criteria.version}:${decision}`;
    const known = keys.current.get(slot);
    if (known) return known;
    const created = crypto.randomUUID();
    keys.current.set(slot, created);
    return created;
  };
}

export function useCriteriaDecision(scope: SessionScope, onSettled: () => void) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [failure, setFailure] = useState<DecisionFailure | null>(null);
  const keyFor = useDecisionKeys();
  async function decide(criteria: CriteriaView, decision: CriteriaDecision, adjustment?: string) {
    setPendingId(criteria.id);
    setFailure(null);
    try {
      await decideCriteria(scope, { criteriaId: criteria.id, artifactVersion: criteria.version, decision, adjustment, requestKey: keyFor(criteria, decision) });
    } catch (error) {
      setFailure({ criteriaId: criteria.id, message: failureMessage(error) });
    } finally {
      setPendingId(null);
      onSettled();
    }
  }
  return {
    pendingId,
    settled: onSettled,
    errorFor: (criteriaId: string) => (failure?.criteriaId === criteriaId ? failure.message : null),
    approve: (criteria: CriteriaView) => decide(criteria, "approve"),
    adjust: (criteria: CriteriaView, adjustment: string) => decide(criteria, "adjust", adjustment),
  };
}

export type CriteriaDecisionState = ReturnType<typeof useCriteriaDecision>;

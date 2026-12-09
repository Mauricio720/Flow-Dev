"use client";

import { Button } from "@/components/ui/button";
import type { PlanningActions as Actions } from "../hooks/usePlanningActions";
import { CONFLICT_NOTICE, UNCERTAIN_NOTICE } from "../planningCopy";
import { reasonMessage } from "../taskCopy";

export function PlanningCommandNotice({ actions }: { actions: Actions }) {
  const { phase, failure } = actions.command;
  if (phase === "conflict") return <div role="alert" className="space-y-2"><p className="text-sm text-destructive">{CONFLICT_NOTICE}</p><Button type="button" variant="outline" size="sm" onClick={actions.reviewed}>Revisar a rota salva</Button></div>;
  if (phase === "uncertain" || phase === "resend") return <div role="status" className="space-y-2"><p className="text-sm text-ink-2">{UNCERTAIN_NOTICE}</p><Button type="button" variant="outline" size="sm" onClick={phase === "resend" ? actions.resend : () => void actions.reconcile()}>{phase === "resend" ? "Reenviar a mesma ação" : "Verificar envio"}</Button></div>;
  if (phase === "rejected" && failure) return <p role="alert" className="text-sm text-destructive">{reasonMessage(failure.reason)}</p>;
  return null;
}

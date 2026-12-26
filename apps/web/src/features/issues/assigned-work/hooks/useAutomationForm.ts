"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { AutomationConfig, AutomationOutcome, AutomationRoute } from "../automationContract";
import { LIMIT_INVALID_MESSAGE } from "../automationFormCopy";
import { FIX_DEFAULT_LABEL } from "../reviewCopy";

const MIN_ROUNDS = 1;
const MAX_ROUNDS = 10;

export type AutomationFailure = Extract<AutomationOutcome, { kind: "failed" }>;
type Input = { route: AutomationRoute; defaults: AutomationConfig; onSubmit: (config: AutomationConfig) => Promise<AutomationOutcome>; onDone: () => void };

const isValidLimit = (limit: number) => Number.isInteger(limit) && limit >= MIN_ROUNDS && limit <= MAX_ROUNDS;

export function useAutomationForm({ route, defaults, onSubmit, onDone }: Input) {
  const [config, setConfig] = useState(defaults);
  const [limit, setLimit] = useState(String(defaults.roundLimit));
  const [limitError, setLimitError] = useState<string | null>(null);
  const [failure, setFailure] = useState<AutomationFailure | null>(null);
  const [sending, setSending] = useState(false);
  const patch = (change: Partial<AutomationConfig>) => setConfig((current) => ({ ...current, ...change }));
  const send = async (next: AutomationConfig) => {
    setSending(true);
    setFailure(null);
    const outcome = await onSubmit(next);
    setSending(false);
    if (outcome.kind === "done") return onDone();
    setFailure(outcome);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const roundLimit = Number(limit);
    setLimitError(isValidLimit(roundLimit) ? null : LIMIT_INVALID_MESSAGE);
    if (isValidLimit(roundLimit)) void send({ ...config, review: route === "direct" ? null : config.review, roundLimit });
  };
  const fixFailure = useMemo(() => (failure?.field === "review.fixes" ? { type: failure.type ?? FIX_DEFAULT_LABEL, message: failure.message } : null), [failure]);
  return { config, patch, limit, setLimit, limitError, failure, fixFailure, sending, submit };
}

export type AutomationFormState = ReturnType<typeof useAutomationForm>;

"use client";

import { useState } from "react";
import type { AgentChoice } from "../terminalContract";
import type { FixChoices } from "../reviewContract";
import type { ReviewStartInput, ReviewStartOutcome } from "./useReviewActions";

type Choices = { reviewer: AgentChoice; fixes: FixChoices };
type Failure = { message: string; type: string | null };
type StartFlags = { partial: boolean; withoutCriteria: boolean };
type Pending = { kind: "partial" } | { kind: "criteria" } | { kind: "sessions"; count: number; flags: StartFlags };

const NO_FLAGS: StartFlags = { partial: false, withoutCriteria: false };

function startInput(choices: Choices, flags: StartFlags, allowOpenSessions: boolean): ReviewStartInput {
  return { reviewer: choices.reviewer, fixes: choices.fixes, partial: flags.partial, allowOpenSessions, ...(flags.withoutCriteria ? { withoutCriteria: true } : {}) };
}

export function useReviewStartFlow(onStart: (input: ReviewStartInput) => Promise<ReviewStartOutcome>, choices: Choices) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const submit = async (flags: StartFlags, allowOpenSessions: boolean) => {
    setBusy(true);
    setFailure(null);
    setPending(null);
    const outcome = await onStart(startInput(choices, flags, allowOpenSessions));
    setBusy(false);
    if (outcome.kind === "sessions_open") setPending({ kind: "sessions", count: outcome.count, flags });
    if (outcome.kind === "failed") setFailure({ message: outcome.message, type: outcome.type ?? null });
  };
  const confirm = () => {
    if (!pending) return Promise.resolve();
    if (pending.kind === "sessions") return submit(pending.flags, true);
    return submit({ partial: pending.kind === "partial", withoutCriteria: pending.kind === "criteria" }, false);
  };
  return { pending, busy, failure, start: () => submit(NO_FLAGS, false), askPartial: () => setPending({ kind: "partial" }), askWithoutCriteria: () => setPending({ kind: "criteria" }), confirm, cancel: () => setPending(null) };
}

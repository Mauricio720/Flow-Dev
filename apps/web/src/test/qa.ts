import type { QaBug, QaContentView, QaCycleView, QaGetView, QaPlanView, QaRoundView } from "@/features/issues/assigned-work/qaContract";
import { OPUS_MAX } from "./terminal";

export const QA_CYCLE_ID = "00000000-0000-4000-8000-0000000000c1";
export const QA_SESSION_ID = "00000000-0000-4000-8000-0000000000c2";
export const QA_EXECUTE_SESSION_ID = "00000000-0000-4000-8000-0000000000c3";
export const QA_IMAGE_ID = "00000000-0000-4000-8000-0000000000c4";

export function qaRoundOf(number: number, patch: Partial<QaRoundView> = {}): QaRoundView {
  return { number, verdict: "rejected", reportPath: `docs/qa/reports/2026-11-29-login-rodada-${number}.md`, reportVersionId: `00000000-0000-4000-8000-0000000000d${number}`, at: `2026-11-29T1${number}:00:00.000Z`, ...patch };
}

export function qaCycleOf(patch: Partial<QaCycleView> = {}): QaCycleView {
  return { id: QA_CYCLE_ID, state: "reviewing", round: 1, revision: 1, stepRole: "qa_plan", qa: OPUS_MAX, executor: OPUS_MAX, failure: null, stopReason: null, sessions: { qa: QA_SESSION_ID, execute: null }, pending: false, needsAnswer: false, rounds: [], ...patch };
}

export function qaOf(cycle: QaCycleView | null, patch: Partial<QaGetView> = {}): QaGetView {
  return { gate: { open: cycle === null, reason: cycle === null ? null : "qa_active" }, defaults: { qa: OPUS_MAX, executor: OPUS_MAX }, cycle, ...patch };
}

export function qaContentOf(markdown: string, images: QaContentView["images"] = []): QaContentView {
  return { report: { markdown }, images, summary: { overview: null, operatorActions: null }, bugs: [] };
}

export const qaPlanOf = (documents: QaPlanView["documents"] = []): QaPlanView => ({ documents });

export function qaBugOf(patch: Partial<QaBug> = {}): QaBug {
  const id = "BUG-20261129-rodape";
  return { id, title: "Rodapé cobre o botão", impact: "Friction", status: "open", available: true, path: `docs/qa/bugs/${id}.md`, persona: null, journeyStep: null, foundInRound: 1, lastRound: 1, details: { summary: null, reproduction: null, expected: null, actual: null }, images: [], ...patch };
}

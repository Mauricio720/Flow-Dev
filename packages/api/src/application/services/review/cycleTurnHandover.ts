import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { CycleTurnDeps, CycleHandover } from "./cycleTurnTypes";
import { qaProfile } from "./cycleProfiles/qaProfile";
import { reviewProfile } from "./cycleProfiles/reviewProfile";

export async function handoverExecution(deps: Pick<CycleTurnDeps, "open" | "messenger">, { cycle, reportPath, at }: CycleHandover) {
  const input = { folder: cycle.tasksFolder, reportPath, basis: cycle.basis };
  const prompt = cycle.kind === "qa" ? qaProfile.prompts.qaExecutionInitialPrompt(input) : undefined;
  if (!cycle.executeSessionId) return void await deps.open.open({ cycle, role: "execute", reportPath, prompt });
  const content = cycle.kind === "qa" ? qaProfile.prompts.qaExecutionContinuationPrompt(input) : reviewProfile.prompts.executeContinuation(input);
  await deps.messenger.send({ cycle, role: "execute", sessionId: cycle.executeSessionId, content, round: cycle.round, startedAt: at });
}

export async function handoverReview(deps: CycleTurnDeps, input: { cycle: ReviewCycleRecord; reportPath: string | null; at: Date }) {
  const { cycle, reportPath, at } = input;
  const role = cycle.kind === "qa" ? "qa" as const : "review" as const;
  const promptInput = { folder: cycle.tasksFolder, reportPath: reportPath ?? "", round: cycle.round, date: at, partial: cycle.partial, basis: cycle.basis };
  const content = cycle.kind === "qa" ? qaProfile.prompts.qaRetestPrompt(promptInput) : reviewProfile.prompts.reviewContinuation(promptInput);
  if (!cycle.reviewSessionId) return void await deps.open.open({ cycle, role, reportPath: reportPath ?? "", prompt: cycle.kind === "qa" ? content : undefined });
  await deps.messenger.send({ cycle, role, sessionId: cycle.reviewSessionId, content, round: cycle.round, startedAt: at });
}

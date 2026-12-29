import { vi, type Mock } from "vitest";
import { trpc } from "@/lib/trpc/client";
import type { AutomationConfig, AutomationData, AutomationView } from "@/features/issues/assigned-work/automationContract";
import { OPUS_MAX } from "./terminal";

type AutomationMocks = { get: { query: Mock }; start: { mutate: Mock }; pause: { mutate: Mock }; resume: { mutate: Mock }; update: { mutate: Mock }; cancel: { mutate: Mock } };

export const automationApi = vi.mocked(trpc.tasks).automation as unknown as AutomationMocks;

export function automationConfigOf(patch: Partial<AutomationConfig> = {}): AutomationConfig {
  return { roundLimit: 3, acceptCaveats: false, review: { reviewer: OPUS_MAX, fixes: { default: OPUS_MAX, byType: [] } }, qa: null, regression: { runner: OPUS_MAX, executor: OPUS_MAX }, publication: { choice: OPUS_MAX, baseBranch: "main" }, ...patch };
}

export function automationOf(patch: Partial<AutomationView> = {}): AutomationView {
  return { id: "00000000-0000-4000-8000-0000000000a1", revision: 1, state: "running", stage: "execution", round: null, config: automationConfigOf(), lockedStages: ["execution"], needsAnswer: false, sessionId: null, pause: null, prUrl: null, events: [], ...patch } as AutomationView;
}

export function automationDataOf(automation: AutomationView | null, patch: Partial<AutomationData> = {}): AutomationData {
  return { eligibility: { available: true, reason: null }, requiresCriteriaApproval: false, requiresPlan: false, route: "plan", defaults: automationConfigOf(), automation, ...patch };
}

import type { ApprovedPlanning, CreateTerminalSessionInput } from "../../database/dao/terminalSessionDao";
import { DEFAULT_PERMISSION_MODE } from "../../terminal/sessionInteraction";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { SessionPurposeKind } from "../../terminal/sessionPurposeKind";
import type { ResolvedPurpose } from "../../terminal/sessionPurposeInput";
import type { VerifiedCheckout } from "../projects/localCheckoutService";
import type { SessionDataFile } from "../../terminal/sessionDataFile";

export type ReviewPurpose = Extract<SessionPurposeKind, "review" | "review_execute" | "qa" | "qa_execute" | "regression" | "regression_execute">;
type LaunchBase = { actorId: string; taskId: string; projectId: string; requestKey: string; choice: AgentChoice; prompt: string };
export type ReviewLaunchInput = LaunchBase & { purpose: ReviewPurpose; reviewCycleId: string };
export type PlanItemLaunchInput = LaunchBase & { purpose: "plan_item"; planItemId: string };
export type PublishLaunchInput = LaunchBase & { purpose: "publish" };
export type ManualTestLaunchInput = LaunchBase & { purpose: "manual_test" };
export type ExecutionReviewLaunchInput = LaunchBase & { purpose: "execution_review" };
export type MapProposalLaunchInput = LaunchBase & { purpose: "map_reconciliation"; dataFile: SessionDataFile };
export type LaunchInput = ReviewLaunchInput | PlanItemLaunchInput | PublishLaunchInput | ManualTestLaunchInput | ExecutionReviewLaunchInput | MapProposalLaunchInput;
export type LaunchContext = { planning: ApprovedPlanning; checkout: VerifiedCheckout; hostId: string; agentAccountId: string | null };

const PLAN_ITEM_PURPOSE = "plan_item";

function purposeColumns(input: LaunchInput) {
  if (input.purpose === PLAN_ITEM_PURPOSE) return { purpose: input.purpose, planItemId: input.planItemId };
  if (input.purpose === "publish" || input.purpose === "manual_test" || input.purpose === "execution_review" || input.purpose === "map_reconciliation") return { purpose: input.purpose };
  return { purpose: input.purpose, reviewCycleId: input.reviewCycleId };
}

export function launchSessionInput(input: LaunchInput, { planning, checkout, hostId, agentAccountId }: LaunchContext): CreateTerminalSessionInput {
  return { taskId: input.taskId, projectId: input.projectId, userId: input.actorId, planningDecisionId: planning.decisionId, route: planning.route, requestKey: input.requestKey, checkoutPath: checkout.path, branch: checkout.branch, dirty: checkout.dirty, runtime: "flow_dev", permissionMode: DEFAULT_PERMISSION_MODE, hostId, agent: input.choice.agent, model: input.choice.model, effort: input.choice.effort, agentAccountId, ...purposeColumns(input) };
}

export function launchedPurpose(input: LaunchInput): ResolvedPurpose | null {
  if (input.purpose !== PLAN_ITEM_PURPOSE) return null;
  return { columns: { purpose: PLAN_ITEM_PURPOSE, planItemId: input.planItemId, ...input.choice }, itemStart: { itemId: input.planItemId, force: false } };
}

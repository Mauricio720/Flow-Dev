import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";
import type { CycleStepRole, ReviewAction, ReviewCycleKind, ReviewCycleState, ReviewRole, ReviewVerdict } from "../../services/review/reviewCycleTypes";
import type { ReviewCycleView } from "../../services/review/reviewCycleView";
import type { ReviewBasis } from "../../services/review/reviewBasis";
import type { FixChoices } from "../../services/review/reviewFixChoices";
import type { BaseIntegrationFile, BaseIntegrationResult, ConflictingPullRequest } from "./baseIntegrationDao";

export type ReviewCycleRecord = {
  id: string; taskId: string; projectId: string; hostId: string; startedBy: string; requestKey: string; codeTree: string | null;
  reviewer: AgentChoice; executor: AgentChoice; kind: ReviewCycleKind; reviewSessionId: string | null; executeSessionId: string | null;
  tasksFolder: string; partial: boolean; basis: ReviewBasis; criteriaId: string | null; state: ReviewCycleState; round: number; attempt: number; revision: number;
  stepRole: CycleStepRole; stepStartedAt: Date | null; pendingAction: ReviewAction | null; pendingBy: string | null;
  pendingAt: Date | null; failure: string | null; failureCode: "round_limit" | null; stopReason: string | null; endedBy: string | null;
  startedAt: Date; updatedAt: Date; endedAt: Date | null;
};

export type NewReviewCycle = Pick<ReviewCycleRecord, "taskId" | "projectId" | "hostId" | "startedBy" | "requestKey" | "tasksFolder" | "partial" | "basis" | "criteriaId"> & { reviewer: AgentChoice; executor: AgentChoice; kind?: ReviewCycleKind; stepRole?: CycleStepRole; fixes?: FixChoices };
export type CycleFixLabelChange = { label: string; choice: AgentChoice; chosen: boolean };
export type CycleAgentChange = { reviewer: AgentChoice; executor: AgentChoice; clearReviewSession: boolean; clearExecuteSession: boolean; fixLabel?: CycleFixLabelChange };
export type ReviewRoundView = { number: number; verdict: ReviewVerdict | null; reportPath: string | null; reportArtifactId: string | null; reviewSessionId: string | null; executeSessionId: string | null };
export type ReviewStepView = { role: ReviewRole; sessionId: string | null; sessionStatus: TerminalSessionStatus | null };

export type IntegrationView = { id: string; baseBranch: string; baseSha: string | null; result: BaseIntegrationResult; files: BaseIntegrationFile[]; extraFiles: string[]; pullRequests: ConflictingPullRequest[] | null; failure: string | null; at: string };
export type RegressionCycleView = Omit<ReviewCycleView, "rounds"> & { endedByName: string | null; stepRole: CycleStepRole; integration: IntegrationView | null; rounds: (ReviewCycleView["rounds"][number] & { integration: IntegrationView | null })[] };

export interface ReviewCycleDao {
  findOpen(taskId: string): Promise<ReviewCycleRecord | null>;
  findLatest(taskId: string): Promise<ReviewCycleRecord | null>;
  findLatestByKind(taskId: string, kind: ReviewCycleKind): Promise<ReviewCycleRecord | null>;
  findByRequestKey(userId: string, requestKey: string, kind?: ReviewCycleKind): Promise<ReviewCycleRecord | null>;
  create(input: NewReviewCycle): Promise<ReviewCycleRecord>;
  requestAction(input: { cycleId: string; revision: number; action: ReviewAction; by: string; at: Date; agents?: CycleAgentChange }): Promise<ReviewCycleRecord | null>;
  view(cycleId: string): Promise<ReviewCycleView | null>;
  viewQa(cycleId: string): Promise<ReviewCycleView | null>;
  viewRegression(cycleId: string): Promise<RegressionCycleView | null>;
}

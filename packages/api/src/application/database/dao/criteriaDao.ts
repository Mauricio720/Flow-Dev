import type { PlanningRoute } from "../../services/tasks/planningContracts";
import type { CriteriaDecision, CriteriaStatus } from "../../terminal/acceptanceCriteria";
import type { SessionPurposeKind } from "../../terminal/sessionPurposeKind";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";

export type CriteriaRecord = {
  id: string;
  taskId: string;
  planningDecisionId: string;
  sessionId: string;
  path: string;
  artifactId: string;
  artifactVersion: number;
  status: CriteriaStatus;
  adjustment: string | null;
  decidedByUserId: string | null;
  decidedByName: string | null;
  decidedAt: Date | null;
  decisionRequestKey: string | null;
  proposedAt: Date;
};

export type CriteriaProposalContext = {
  session: { id: string; taskId: string; projectId: string; purpose: SessionPurposeKind; route: PlanningRoute; status: TerminalSessionStatus };
  currentDecisionId: string | null;
  switchConfirmedInSession: boolean;
  approvedPath: string | null;
  hasPendingProposal: boolean;
};
export type CriteriaTimelineRow = CriteriaRecord & { content: string };
export type CapturedCriteria = { artifactId: string; version: number };
export type InsertPendingCriteriaInput = { taskId: string; planningDecisionId: string; sessionId: string; path: string; artifactId: string; artifactVersion: number; proposedAt: Date };
export type DecideCriteriaInput = { criteriaId: string; sessionId: string; artifactVersion: number; decision: CriteriaDecision; adjustment: string | null; actorId: string; requestKey: string; decidedAt: Date; message: string };
export type DecideCriteriaOutcome = { outcome: "decided" | "replayed" | "already_decided" | "stale_version" | "not_found"; record: CriteriaRecord | null };

export interface CriteriaDao {
  readProposalContext(sessionId: string): Promise<CriteriaProposalContext | null>;
  capturedVersion(taskId: string, path: string): Promise<CapturedCriteria | null>;
  insertPending(input: InsertPendingCriteriaInput): Promise<{ created: boolean; record: CriteriaRecord }>;
  decide(input: DecideCriteriaInput): Promise<DecideCriteriaOutcome>;
  capturedContent(record: CriteriaRecord): Promise<string | null>;
  findById(id: string): Promise<CriteriaRecord | null>;
  findApprovedForDecision(planningDecisionId: string): Promise<CriteriaRecord | null>;
}

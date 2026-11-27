import type { ReviewCycleState } from "../review/reviewCycleTypes";
import type { SessionAgent } from "../../terminal/sessionAgentCatalog";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";

export type WorkStage = "planning" | "spec" | "tasks" | "execution" | "review";
export type WorkStageState = "done" | "current" | "failed" | "pending" | "yours";
export type TaskCounts = { completed: number; total: number };
export type SessionProgress = { agent: SessionAgent; status: TerminalSessionStatus };
export type ReviewProgress = { round: number; state: ReviewCycleState; reviewer: SessionAgent; executor: SessionAgent; needsAnswer: boolean };
export type TaskSetFacts = { readable: true; completed: number; total: number } | { readable: false };
export type WorkProgressFacts = { route: string | null; planningStatus: string | null; review: ReviewProgress | null; latestSession: SessionProgress | null; hasActiveSession: boolean; taskSet: TaskSetFacts | null; hasSpec: boolean };
export type WorkProgress = { route: string | null; stage: WorkStage; stageState: WorkStageState; tasks: TaskCounts | null; session: SessionProgress | null; review: ReviewProgress | null };

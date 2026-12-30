import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";
import type { PlanRunRecord } from "./planRunDao";

export type PlanRunCurrentSession = { status: TerminalSessionStatus; launchError: string | null };
export type PlanRunTurnState = { lastTurnEndedAt: Date | null; lastUserMessageAt: Date | null; queued: boolean; lastAssistantText: string | null };

export interface PlanRunWorkerDao {
  listRunningForHost(hostId: string): Promise<PlanRunRecord[]>;
  listPausedForHost(hostId: string): Promise<PlanRunRecord[]>;
  agentWorking(taskId: string): Promise<boolean>;
  currentSession(sessionId: string): Promise<PlanRunCurrentSession | null>;
  openItemSessionIds(taskId: string, itemIds?: string[]): Promise<string[]>;
  turnState(sessionId: string): Promise<PlanRunTurnState>;
}

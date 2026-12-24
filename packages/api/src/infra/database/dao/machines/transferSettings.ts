import { and, eq, inArray, ne } from "drizzle-orm";
import { CHECKOUT_MODE, WORKTREE_MODE } from "../../../../application/worktrees/worktreeChoice";
import type { Database } from "../../client";
import { agentAccounts, taskAgentAccounts, taskWorktreeChoices } from "../../schema";

type SettingsInput = { taskId: string; destinationHostId: string; actorId: string; at: Date };

function accountsOfOtherMachines(database: Database, input: Pick<SettingsInput, "taskId" | "destinationHostId">) {
  const elsewhere = database.select({ id: agentAccounts.id }).from(agentAccounts).where(ne(agentAccounts.hostId, input.destinationHostId));
  return and(eq(taskAgentAccounts.taskId, input.taskId), inArray(taskAgentAccounts.accountId, elsewhere));
}

export async function adjustWorkSettings(database: Database, input: SettingsInput) {
  const chosen = { mode: WORKTREE_MODE, chosenByUserId: input.actorId, chosenAt: input.at };
  await database.insert(taskWorktreeChoices).values({ taskId: input.taskId, ...chosen }).onConflictDoUpdate({ target: taskWorktreeChoices.taskId, set: chosen, setWhere: eq(taskWorktreeChoices.mode, CHECKOUT_MODE) });
  await database.delete(taskAgentAccounts).where(accountsOfOtherMachines(database, input));
}

export async function hasAccountsElsewhere(database: Database, input: Pick<SettingsInput, "taskId" | "destinationHostId">) {
  const [row] = await database.select({ provider: taskAgentAccounts.provider }).from(taskAgentAccounts).where(accountsOfOtherMachines(database, input)).limit(1);
  return row !== undefined;
}

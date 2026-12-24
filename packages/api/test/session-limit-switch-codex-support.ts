import type { CodexStatus } from "../src/application/terminal/codexCatalog";
import { DrizzleAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleTaskAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import type { PlanningSetup } from "./planning-support";
import { FAILOVER_NOW, seedReading } from "./work-account-failover-support";
import { switchWorld } from "./account-switch-support";

export const CODEX_MODEL = "gpt-5.5";
const OTHER_MODEL = "gpt-5.4";

function catalogOffering(modelIds: string[]): CodexStatus {
  const models = modelIds.map((id) => ({ id, label: id, isDefault: false, efforts: ["high"], defaultEffort: "high" }));
  return { available: true, reason: null, version: "1.0.0", models, refreshedAt: FAILOVER_NOW.toISOString() };
}

async function seedCodexAccount(setup: PlanningSetup, input: { label: string; modelIds: string[]; percent: number }) {
  const accounts = new DrizzleAgentAccountDao(setup.database);
  const account = await accounts.insert({ ownerUserId: setup.ownerId, hostId: machineIdentity(), provider: "codex", label: input.label });
  await accounts.saveCheck({ id: account.id, status: "logged_in", identity: null, plan: null, codexCatalog: catalogOffering(input.modelIds), checkedAt: FAILOVER_NOW });
  await seedReading(setup, { accountId: account.id, percent: input.percent, provider: "codex" });
  return account;
}

export async function codexSwitchWorld() {
  const world = await switchWorld();
  const { setup } = world;
  const pessoal = await seedCodexAccount(setup, { label: "Pessoal", modelIds: [CODEX_MODEL], percent: 100 });
  const trabalho = await seedCodexAccount(setup, { label: "Trabalho", modelIds: [OTHER_MODEL], percent: 10 });
  const extra = await seedCodexAccount(setup, { label: "Extra", modelIds: [CODEX_MODEL, OTHER_MODEL], percent: 50 });
  await seedReading(setup, { accountId: null, percent: 100, provider: "codex" });
  await new DrizzleTaskAgentAccountDao(setup.database).set({ taskId: setup.taskId, provider: "codex", accountId: pessoal.id, chosenBy: setup.ownerId, version: 0 });
  return { ...world, codexPessoal: pessoal, codexTrabalho: trabalho, codexExtra: extra };
}

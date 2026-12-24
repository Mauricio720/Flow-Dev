import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { criteriaAdjustMessage, criteriaApprovedMessage } from "../src/application/services/terminal/criteriaPromptCopy";
import { DIRECT_VERIFICATION_RULE } from "../src/application/services/terminal/directPromptCopy";
import { FEATURE_TESTS_RULE } from "../src/application/services/terminal/featureTestsRule";
import { ROUTE_SWITCH_CONFIRMED_MESSAGE } from "../src/application/services/terminal/terminalPromptCopy";
import { taskAcceptanceCriteria, taskArtifacts, taskPlanningDecisions, taskTerminalSessions, tasks } from "../src/infra/database/schema";
import { publishedTask, seedReview } from "./planning-support";
import { terminalHarness } from "./terminal-harness";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders, gitClone, linkClone } from "./terminal-support";
import { sessionValues } from "./terminal-tracking-support";
import { CRITERIA_PATH, approveReplan } from "./criteria-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const RECORD_PARTS = ["/flow-dev:direct-executor", "Antes de qualquer outra mudança", "docs/specs/<pasta>/criterios.md", "\"Critérios de aceite\"", "\"Testes previstos\"", "\"Fora do escopo\"", "```flow-dev-criterios\narquivo: docs/specs/<pasta>/criterios.md\n```", "não implemente antes dela"];

async function directWork() {
  const setup = await publishedTask();
  await seedReview(setup, { recommendedRoute: "direct_execution", selectedRoute: "direct_execution", complexity: "low" });
  const [planning] = await setup.database.select().from(taskPlanningDecisions);
  await setup.database.update(taskPlanningDecisions).set({ status: "approved", approvedByUserId: setup.ownerId, approvedAt: new Date("2026-11-27T09:00:00Z") }).where(eq(taskPlanningDecisions.id, planning!.id));
  await setup.database.update(tasks).set({ planningStatus: "approved", planningDecisionId: planning!.id }).where(eq(tasks.id, setup.taskId));
  await linkClone(setup, await gitClone());
  const harness = await terminalHarness(setup);
  const preflight = async () => (await harness.caller.terminal.preflight({ projectId: setup.project.id, taskId: setup.taskId })).defaultPrompt;
  const approve = async () => {
    const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, planning!.id, { route: "direct_execution", status: "ended" })).returning();
    const [artifact] = await setup.database.insert(taskArtifacts).values({ taskId: setup.taskId, projectId: setup.project.id, relativePath: CRITERIA_PATH, latestVersion: 1 }).returning();
    await setup.database.insert(taskAcceptanceCriteria).values({ taskId: setup.taskId, planningDecisionId: planning!.id, sessionId: session!.id, path: CRITERIA_PATH, artifactId: artifact!.id, artifactVersion: 1, status: "approved", decidedByUserId: setup.ownerId, decidedAt: new Date("2026-11-27T10:00:00Z"), decisionRequestKey: crypto.randomUUID() });
  };
  return { setup, preflight, approve };
}

describe("direct execution prompts and criteria messages", () => {
  it("V-03a opens a direct session without approval asking for the three sections, the block and a pause", async () => {
    const prompt = await (await directWork()).preflight();
    for (const part of RECORD_PARTS) expect(prompt).toContain(part);
    expect(prompt.startsWith("/flow-dev:direct-executor Prepare a implementação")).toBe(true);
    expect(prompt).not.toContain("Implemente a Issue abaixo");
  });

  it("V-03b and V-05d implement against the approved path until a replan asks for new criteria", async () => {
    const work = await directWork();
    await work.approve();
    const approved = await work.preflight();
    expect(approved.startsWith(`/flow-dev:direct-executor Implemente a Issue abaixo cumprindo os critérios aprovados em ${CRITERIA_PATH}`)).toBe(true);
    expect(approved).toContain("sem alterar esse arquivo nem gravar outros critérios");
    expect(approved).toContain(DIRECT_VERIFICATION_RULE);
    expect(approved).not.toContain("flow-dev-criterios");
    await approveReplan(work.setup);
    expect((await work.preflight()).startsWith("/flow-dev:direct-executor Prepare a implementação")).toBe(true);
  });

  it("V-03c the confirmed switch asks for criteria and a pause, using earlier answers as decisions", () => {
    for (const part of RECORD_PARTS) expect(ROUTE_SWITCH_CONFIRMED_MESSAGE).toContain(part);
    expect(ROUTE_SWITCH_CONFIRMED_MESSAGE).toContain("use as respostas já dadas como decisões");
    expect(ROUTE_SWITCH_CONFIRMED_MESSAGE).not.toContain("Implemente a Issue desta sessão");
  });

  it("V-03d the adjustment carries the text and the path and asks to rewrite without implementing", () => {
    const message = criteriaAdjustMessage(CRITERIA_PATH, "inclua o caso de e-mail inválido");
    expect(message).toContain("inclua o caso de e-mail inválido");
    expect(message).toContain(`Ajuste ${CRITERIA_PATH} conforme o pedido, grave o arquivo de novo`);
    expect(message).toContain(`\`\`\`flow-dev-criterios\narquivo: ${CRITERIA_PATH}\n\`\`\``);
    expect(message).toContain("não implemente antes dela");
  });

  it("V-03e the approval starts with the executor, keeps criteria and tests fixed and repeats the verification rule", () => {
    const message = criteriaApprovedMessage(CRITERIA_PATH);
    expect(message.startsWith("/flow-dev:direct-executor")).toBe(true);
    expect(message).toContain(`cumprindo esses critérios e os testes previstos, sem alterar o arquivo`);
    expect(message.endsWith(DIRECT_VERIFICATION_RULE)).toBe(true);
    expect(DIRECT_VERIFICATION_RULE).toBe(`${FEATURE_TESTS_RULE} Resuma o que mudou e o que foi verificado. Não faça commit, push nem PR sem eu pedir.`);
  });
});

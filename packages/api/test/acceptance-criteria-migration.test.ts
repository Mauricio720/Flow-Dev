import { afterEach, describe, expect, it } from "vitest";
import { applyMigration } from "./database";
import { closeTaskFixture } from "./task-api-support";
import { DECIDED_AT, criteriaWorld, violated } from "./acceptance-criteria-migration-support";

afterEach(closeTaskFixture);

describe("0060 acceptance criteria migration", () => {
  it("V-11c persists a pending proposal without decision fields", async () => {
    const { insert } = await criteriaWorld();
    expect((await insert())[0]).toMatchObject({ status: "pending", adjustment: null, decidedByUserId: null, decidedAt: null, decisionRequestKey: null, artifactVersion: 1 });
  });

  it.each([
    ["pending with decision fields", { status: "pending", decidedAt: DECIDED_AT }, "task_acceptance_criteria_decision_check"],
    ["path outside docs/specs", { path: "docs/other/criterios.md" }, "task_acceptance_criteria_path_check"],
    ["version zero", { artifactVersion: 0 }, "task_acceptance_criteria_artifact_version_check"],
    ["pending with adjustment", { adjustment: "texto" }, "task_acceptance_criteria_adjustment_check"],
  ])("V-11c rejects %s", async (_label, overrides, constraint) => {
    const { insert } = await criteriaWorld();
    expect(await violated(insert(overrides))).toBe(constraint);
  });

  it("V-11c rejects decided rows missing authorship and adjustments outside 1..2000", async () => {
    const { insert, decided, newSession } = await criteriaWorld();
    expect(["task_acceptance_criteria_status_check", "task_acceptance_criteria_decision_check"]).toContain(await violated(insert(decided("rejected"))));
    expect(await violated(insert({ status: "approved" }))).toBe("task_acceptance_criteria_decision_check");
    expect(await violated(insert(decided("approved", { decisionRequestKey: null })))).toBe("task_acceptance_criteria_decision_check");
    expect(await violated(insert(decided("adjust_requested")))).toBe("task_acceptance_criteria_adjustment_check");
    expect(await violated(insert(decided("adjust_requested", { adjustment: "" })))).toBe("task_acceptance_criteria_adjustment_check");
    expect(await violated(insert(decided("adjust_requested", { adjustment: "   " })))).toBe("task_acceptance_criteria_adjustment_check");
    expect(await violated(insert(decided("adjust_requested", { adjustment: "a".repeat(2001) })))).toBe("task_acceptance_criteria_adjustment_check");
    expect(await violated(insert(decided("approved", { adjustment: "texto" })))).toBe("task_acceptance_criteria_adjustment_check");
    expect((await insert(decided("adjust_requested", { adjustment: "a" })))[0]!.adjustment).toBe("a");
    expect((await insert({ ...decided("adjust_requested", { adjustment: "b".repeat(2000) }), sessionId: await newSession() }))[0]!.adjustment).toHaveLength(2000);
  });

  it("V-11c allows one pending per session and one approved per planning decision", async () => {
    const { insert, decided, newSession } = await criteriaWorld();
    await insert();
    expect(await violated(insert())).toBe("task_acceptance_criteria_session_pending_unique");
    await insert(decided("approved"));
    expect(await violated(insert({ ...decided("approved"), sessionId: await newSession() }))).toBe("task_acceptance_criteria_decision_approved_unique");
    expect((await insert({ sessionId: await newSession() }))[0]!.status).toBe("pending");
  });

  it("V-11b keeps rows created before 0060 as tasks basis with no switch choices and enforces the basis pairing", async () => {
    const { setup, insert, cycle, routeSwitch } = await criteriaWorld();
    await applyMigration(setup.client, "0070_execution_reviews_rollback");
    await applyMigration(setup.client, "0060_acceptance_criteria_rollback");
    const [legacyCycle] = await setup.client`insert into task_review_cycles (task_id, project_id, host_id, started_by, request_key, reviewer_agent, reviewer_model, reviewer_effort, executor_agent, executor_model, executor_effort, tasks_folder, partial, state) values (${setup.taskId}, ${setup.project.id}, 'host-test', ${setup.ownerId}, ${crypto.randomUUID()}, 'claude', 'opus', 'max', 'codex', 'gpt-5-codex', 'high', 'docs/specs/legado', false, 'approved') returning id`;
    const [legacySwitch] = await setup.client`insert into task_route_switches (task_id, planning_decision_id, session_id, from_route, to_route, summary, reasons) select task_id, planning_decision_id, id, 'prd', 'direct_execution', 'Resumo', '["Motivo"]'::jsonb from task_terminal_sessions where task_id = ${setup.taskId} limit 1 returning id`;
    await applyMigration(setup.client, "0060_acceptance_criteria");
    const [cycleRow] = await setup.client`select basis, criteria_id, tasks_folder from task_review_cycles where id = ${legacyCycle!.id}`;
    const [switchRow] = await setup.client`select previous_model, previous_effort, chosen_model, chosen_effort, status from task_route_switches where id = ${legacySwitch!.id}`;
    expect(cycleRow).toEqual({ basis: "tasks", criteria_id: null, tasks_folder: "docs/specs/legado" });
    expect(switchRow).toEqual({ previous_model: null, previous_effort: null, chosen_model: null, chosen_effort: null, status: "pending" });
    const [criteria] = await insert();
    expect(await violated(cycle({ basis: "other" }))).toBe("task_review_cycles_basis_check");
    expect(await violated(cycle({ basis: "criteria" }))).toBe("task_review_cycles_criteria_basis_check");
    expect(await violated(cycle({ basis: "issue", criteriaId: criteria!.id }))).toBe("task_review_cycles_criteria_basis_check");
    expect(await violated(cycle({ basis: "tasks", criteriaId: criteria!.id }))).toBe("task_review_cycles_criteria_basis_check");
    expect(await setup.client`select id, basis from task_review_cycles`).toEqual([{ id: legacyCycle!.id, basis: "tasks" }]);
    expect((await cycle({ basis: "criteria", criteriaId: criteria!.id }))[0]).toMatchObject({ basis: "criteria", criteriaId: criteria!.id });
    expect((await routeSwitch({ status: "declined", decidedByUserId: setup.ownerId, decidedAt: DECIDED_AT, decisionRequestKey: crypto.randomUUID(), previousModel: "opus", previousEffort: "max", chosenModel: "sonnet", chosenEffort: "high" }))[0]).toMatchObject({ previousModel: "opus", chosenEffort: "high" });
  });

  it("V-11d rolls back the new table and columns after stopping criteria and issue cycles, preserving legacy rows", async () => {
    const { setup, insert, decided, cycle, routeSwitch } = await criteriaWorld();
    const [legacy] = await cycle({ tasksFolder: "docs/specs/legado" });
    const [criteria] = await insert(decided("approved"));
    const [criteriaCycle] = await cycle({ basis: "criteria", criteriaId: criteria!.id, tasksFolder: "docs/specs/login-sem-senha", state: "reviewing" });
    const [issueCycle] = await cycle({ basis: "issue", tasksFolder: "docs/specs/issue-42" });
    const [switchRow] = await routeSwitch({ status: "confirmed", decidedByUserId: setup.ownerId, decidedAt: DECIDED_AT, decisionRequestKey: crypto.randomUUID(), previousModel: "opus", previousEffort: "max", chosenModel: "sonnet", chosenEffort: "high" });
    await setup.client`update task_review_cycles set state = 'stopped', ended_at = now() where basis in ('criteria','issue') and state not in ('approved','accepted','stopped')`;
    await applyMigration(setup.client, "0070_execution_reviews_rollback");
    await applyMigration(setup.client, "0060_acceptance_criteria_rollback");
    const [tables] = await setup.client`select to_regclass('task_acceptance_criteria') as criteria`;
    const newColumns = await setup.client`select column_name from information_schema.columns where (table_name = 'task_review_cycles' and column_name in ('basis','criteria_id')) or (table_name = 'task_route_switches' and column_name in ('previous_model','previous_effort','chosen_model','chosen_effort'))`;
    const cycles = await setup.client`select id, state, tasks_folder from task_review_cycles order by tasks_folder`;
    const switches = await setup.client`select id, status from task_route_switches`;
    expect({ criteria: tables!.criteria, columns: newColumns.length }).toEqual({ criteria: null, columns: 0 });
    expect(cycles).toEqual([{ id: issueCycle!.id, state: "approved", tasks_folder: "docs/specs/issue-42" }, { id: legacy!.id, state: "approved", tasks_folder: "docs/specs/legado" }, { id: criteriaCycle!.id, state: "stopped", tasks_folder: "docs/specs/login-sem-senha" }]);
    expect(switches).toEqual([{ id: switchRow!.id, status: "confirmed" }]);
    await applyMigration(setup.client, "0060_acceptance_criteria");
    await applyMigration(setup.client, "0070_execution_reviews");
  });
});

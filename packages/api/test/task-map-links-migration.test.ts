import { afterEach, describe, expect, it } from "vitest";
import "./task-map-links-migration-cases";
import { applyMigration } from "./database";
import { closeTaskFixture, draft, seedTask, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("0082 task map links migration", () => {
  it("V-13a keeps old tasks and revisions outside the new target requirement", async () => {
    const setup = await taskFixture();
    await applyMigration(setup.client, "0084_map_work_cycle_rollback");
    await seedTask(setup);
    await applyMigration(setup.client, "0082_task_map_links_rollback");
    await applyMigration(setup.client, "0082_task_map_links");
    const rows = await setup.client`select requires_map_target, map_origin, (select canonical_draft from task_draft_revisions where id = ${setup.revisionId}) as draft from tasks where id = ${setup.taskId}`;
    expect(rows).toEqual([{ requires_map_target: false, map_origin: null, draft }]);
  });

  it("rolls back 0083 with acceptance receipts and restores the check", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    await setup.client`insert into task_command_receipts(project_id,actor_user_id,action,request_key,payload_hash,task_id,accepted_result) values (${setup.project.id},${setup.ownerId},'acceptMapEntity',${crypto.randomUUID()},'hash',${setup.taskId},'{}'),(${setup.project.id},${setup.ownerId},'start',${crypto.randomUUID()},'hash',${setup.taskId},'{}')`;
    await applyMigration(setup.client, "0083_task_map_entity_acceptance_rollback");
    expect(await setup.client`select action from task_command_receipts`).toEqual([{ action: "start" }]);
    await expect(setup.client`delete from task_command_receipts where action='start'`).rejects.toThrow();
    await applyMigration(setup.client, "0083_task_map_entity_acceptance");
    await setup.client`insert into task_command_receipts(project_id,actor_user_id,action,request_key,payload_hash,task_id,accepted_result) values (${setup.project.id},${setup.ownerId},'acceptMapEntity',${crypto.randomUUID()},'hash',${setup.taskId},'{}')`;
  });
});

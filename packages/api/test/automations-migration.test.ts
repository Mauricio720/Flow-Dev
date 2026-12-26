import { afterEach, describe, expect, it } from "vitest";
import { applyMigration, testDatabase } from "./database";

let close: (() => Promise<void>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

describe("0078 task automations migration", () => {
  it("adds automation tables and nullable stage columns and fully rolls them back", async () => {
    const database = await testDatabase();
    close = database.close;
    await applyMigration(database.client, "0078_task_automations_rollback");
    const before = await database.client`select table_name from information_schema.tables where table_name in ('task_automations','task_automation_events') order by table_name`;
    expect(before).toEqual([]);
    await applyMigration(database.client, "0078_task_automations");
    const state = await database.client`select (select count(*) from task_automations) as automations, (select count(*) from task_automation_events) as events, (select is_nullable from information_schema.columns where table_name = 'task_review_cycles' and column_name = 'failure_code') as failure_nullable, (select is_nullable from information_schema.columns where table_name = 'task_session_plan_runs' and column_name = 'pause_code') as pause_nullable`;
    expect(state).toEqual([{ automations: "0", events: "0", failure_nullable: "YES", pause_nullable: "YES" }]);
    await applyMigration(database.client, "0078_task_automations_rollback");
    const removed = await database.client`select to_regclass('task_automations') as automations, to_regclass('task_automation_events') as events, exists(select 1 from information_schema.columns where table_name = 'task_review_cycles' and column_name = 'failure_code') as failure_code, exists(select 1 from information_schema.columns where table_name = 'task_session_plan_runs' and column_name = 'pause_code') as pause_code`;
    expect(removed).toEqual([{ automations: null, events: null, failure_code: false, pause_code: false }]);
  });

  it("registers the migration after 0077", async () => {
    const journal = await import("node:fs/promises").then(({ readFile }) => readFile(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8"));
    const entries = (JSON.parse(journal) as { entries: { tag: string; when: number }[] }).entries;
    const current = entries.find((entry) => entry.tag === "0078_task_automations");
    expect(current?.when).toBe(1795800000019);
    expect(current!.when).toBeGreaterThan(entries.find((entry) => entry.tag === "0077_comprehension_stages")!.when);
  });
});

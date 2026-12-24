import { afterEach, describe, expect, it } from "vitest";
import { applyMigration } from "./database";
import { closeTaskFixture } from "./task-api-support";
import { executionWorld, seedSession } from "./terminal-execution-support";

afterEach(closeTaskFixture);

describe("0074 account failover migration", () => {
  it("V-02a creates the table and the chain column, allows one successor per session and rolls back", async () => {
    const world = await executionWorld();
    const { client } = world.setup;
    const [schema] = await client`select to_regclass('task_account_failover') as failover_table, (select count(*)::int from information_schema.columns where table_name = 'task_terminal_sessions' and column_name = 'continues_session_id') as chain_column`;
    expect(schema).toEqual({ failover_table: "task_account_failover", chain_column: 1 });
    const previous = await seedSession(world);
    await seedSession(world, { continuesSessionId: previous.id });
    await expect(seedSession(world, { continuesSessionId: previous.id })).rejects.toMatchObject({ cause: { constraint_name: "task_terminal_sessions_continues_unique" } });
    await seedSession(world);
    await client`delete from task_terminal_sessions where continues_session_id is not null`;
    await applyMigration(client, "0074_account_failover_rollback");
    const [rolledBack] = await client`select to_regclass('task_account_failover') as failover_table, (select count(*)::int from information_schema.columns where table_name = 'task_terminal_sessions' and column_name = 'continues_session_id') as chain_column`;
    expect(rolledBack).toEqual({ failover_table: null, chain_column: 0 });
    await applyMigration(client, "0074_account_failover");
  });
});

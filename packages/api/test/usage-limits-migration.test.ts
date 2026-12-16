import { afterEach, describe, expect, it } from "vitest";
import { applyMigration, testDatabase } from "./database";

const TOKEN_COLUMNS = ["tokens_at", "tokens_base", "tokens_cache_read", "tokens_cache_write", "tokens_input", "tokens_output"];

describe("0069 usage limits migration", () => {
  let close: (() => Promise<void>) | undefined;
  afterEach(async () => close?.());

  it("creates the limits table and token columns, refuses other providers and rolls back", async () => {
    const setup = await testDatabase(false, "0069_usage_limits");
    close = setup.close;
    await applyMigration(setup.client, "0069_usage_limits");
    const [schema] = await setup.client`select to_regclass('agent_usage_limits') as limits_table`;
    expect(schema).toEqual({ limits_table: "agent_usage_limits" });
    const columns = await setup.client`select column_name, data_type, is_nullable from information_schema.columns where table_name = 'task_terminal_sessions' and column_name like 'tokens_%' order by column_name`;
    expect(columns.map((column) => column.column_name)).toEqual(TOKEN_COLUMNS);
    expect(columns.find((column) => column.column_name === "tokens_input")).toMatchObject({ data_type: "bigint", is_nullable: "YES" });
    expect(columns.find((column) => column.column_name === "tokens_base")).toMatchObject({ data_type: "jsonb", is_nullable: "YES" });
    await expect(setup.client`insert into agent_usage_limits (host_id, provider) values ('host-1', 'gemini')`).rejects.toThrow(/agent_usage_limits_provider_check/);
    await applyMigration(setup.client, "0069_usage_limits_rollback");
    const [rolledBack] = await setup.client`select to_regclass('agent_usage_limits') as limits_table, (select count(*)::int from information_schema.columns where table_name = 'task_terminal_sessions' and column_name like 'tokens_%') as token_columns`;
    expect(rolledBack).toEqual({ limits_table: null, token_columns: 0 });
    await applyMigration(setup.client, "0069_usage_limits");
  });
});

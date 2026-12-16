import { hostname, userInfo } from "node:os";
import type { Sql } from "postgres";

const HOUR_MS = 3_600_000;
const FIVE_HOUR_RESET_HOURS = 3;
const WEEK_RESET_HOURS = 144;
const HOST_ID = `${hostname()}:${userInfo().username}`;

type Window = { label: string; usedPercent: number; resetsAt: string; minutes: number };

function hoursFromNow(hours: number) {
  return new Date(Date.now() + hours * HOUR_MS).toISOString();
}

export function fiveHourWindow(usedPercent: number): Window {
  return { label: "Janela de 5 h", usedPercent, resetsAt: hoursFromNow(FIVE_HOUR_RESET_HOURS), minutes: 300 };
}

export function weekWindow(usedPercent: number): Window {
  return { label: "Semana", usedPercent, resetsAt: hoursFromNow(WEEK_RESET_HOURS), minutes: 10_080 };
}

function viewOf(sql: Sql, windows: Window[]) {
  return sql.json({ available: true, windows, extra: null });
}

export async function seedAccountLimits(sql: Sql, accountId: string, windows: Window[]) {
  await sql`insert into agent_usage_limits (host_id, provider, account_id, limits, read_at) values (${HOST_ID}, 'claude', ${accountId}, ${viewOf(sql, windows)}, now())`;
}

export async function seedDefaultClaudeLimits(sql: Sql, windows: Window[]) {
  await sql`
    insert into agent_usage_limits (host_id, provider, limits, read_at) values (${HOST_ID}, 'claude', ${viewOf(sql, windows)}, now())
    on conflict (host_id, provider) where account_id is null
    do update set limits = excluded.limits, read_at = excluded.read_at, failed_at = null, failure = null`;
}

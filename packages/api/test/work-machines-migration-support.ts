import { applyMigration } from "./database";
import { executionWorld, seedSession } from "./terminal-execution-support";
import { CASA, NOTEBOOK } from "./two-machines-support";

export type MigrationWorld = Awaited<ReturnType<typeof beforeWorkMachines>>;

export async function beforeWorkMachines() {
  const world = await executionWorld();
  const { client, project } = world.setup;
  await applyMigration(client, "0075_work_machines_rollback");
  const session = (hostId: string | null, openedAt: string, overrides: Record<string, unknown> = {}) => seedSession(world, { hostId, openedAt: new Date(openedAt), ...overrides });
  const host = (hostId: string, heartbeatAt: string) => client`insert into terminal_session_hosts (host_id, worker_id, heartbeat_at) values (${hostId}, ${`${hostId}-worker`}, ${heartbeatAt})`;
  const checkout = (userId: string) => client`insert into project_local_checkouts (user_id, project_id, path, verified_at) values (${userId}, ${project.id}, '/work/shop', now())`;
  const migrate = () => applyMigration(client, "0075_work_machines");
  const owners = () => client`select host_id, version, assigned_by from task_machines`;
  const checkoutHost = async (userId: string) => (await client`select host_id from project_local_checkouts where user_id = ${userId}`).map((row) => row.host_id);
  return { setup: world.setup, session, host, checkout, migrate, owners, checkoutHost };
}

export async function sessionsInCasaThenNotebook(world: MigrationWorld) {
  await world.session(CASA, "2026-12-01T10:00:00.000Z");
  await world.session(NOTEBOOK, "2026-12-02T10:00:00.000Z");
}

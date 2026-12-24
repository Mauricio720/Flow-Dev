import { eq, sql } from "drizzle-orm";
import type { HostBeat, SessionHostDao } from "../../../../application/terminal/sessionInteractionPorts";
import type { CodexStatus } from "../../../../application/terminal/codexCatalog";
import type { Database } from "../../client";
import { terminalSessionHosts } from "../../schema";

const SIGNAL_LIMIT_SECONDS = 120;
const DATABASE_NOW = sql`now()`;
const SEEN_AT = sql`coalesce(${terminalSessionHosts.lastSeenAt}, ${terminalSessionHosts.heartbeatAt})`;
const WITHIN_SIGNAL_LIMIT = sql<boolean>`${SEEN_AT} > now() - make_interval(secs => ${SIGNAL_LIMIT_SECONDS})`;

export class DrizzleSessionHostDao implements SessionHostDao {
  constructor(private readonly database: Database) {}

  async beat(input: HostBeat) {
    const values = { hostId: input.hostId, workerId: input.workerId, heartbeatAt: input.heartbeatAt };
    await this.database.insert(terminalSessionHosts).values({ ...values, lastSeenAt: DATABASE_NOW }).onConflictDoUpdate({ target: terminalSessionHosts.hostId, set: { workerId: input.workerId, heartbeatAt: input.heartbeatAt, lastSeenAt: DATABASE_NOW } });
  }

  async presence(hostId: string) {
    const [row] = await this.database.select({ online: WITHIN_SIGNAL_LIMIT, lastSeenAt: sql`${SEEN_AT}`.mapWith(terminalSessionHosts.heartbeatAt) }).from(terminalSessionHosts).where(eq(terminalSessionHosts.hostId, hostId)).limit(1);
    return row ?? { online: false, lastSeenAt: null };
  }

  async lastBeat(hostId: string): Promise<HostBeat | null> {
    const [row] = await this.database.select().from(terminalSessionHosts).where(eq(terminalSessionHosts.hostId, hostId)).limit(1);
    return row ?? null;
  }

  async codexStatus(hostId: string): Promise<CodexStatus | null> {
    const [row] = await this.database.select({ status: terminalSessionHosts.codexStatus }).from(terminalSessionHosts).where(eq(terminalSessionHosts.hostId, hostId)).limit(1);
    return row ? row.status as CodexStatus | null : null;
  }

  async publishCodexStatus(input: { hostId: string; status: CodexStatus }) {
    await this.database.update(terminalSessionHosts).set({ codexStatus: input.status }).where(eq(terminalSessionHosts.hostId, input.hostId));
  }
}

import { eq } from "drizzle-orm";
import type { SessionChainDao } from "../../../../application/database/dao/sessionChainDao";
import type { Database } from "../../client";
import { taskTerminalSessions } from "../../schema";

const MAX_CHAIN_LENGTH = 50;

type ChainLink = { id: string; account: string | null };

export class DrizzleSessionChainDao implements SessionChainDao {
  constructor(private readonly database: Database) {}

  async accountsLeftBy(sessionId: string): Promise<(string | null)[]> {
    const links = await this.linksFromNewest(sessionId);
    return [...new Set(links.map((link) => link.account))];
  }

  async idsFromRoot(sessionId: string): Promise<string[]> {
    const links = await this.linksFromNewest(sessionId);
    return links.map((link) => link.id).reverse();
  }

  private async linksFromNewest(sessionId: string) {
    const links: ChainLink[] = [];
    let next: string | null = sessionId;
    while (next && links.length < MAX_CHAIN_LENGTH) {
      const [row] = await this.database.select({ id: taskTerminalSessions.id, account: taskTerminalSessions.agentAccountId, previous: taskTerminalSessions.continuesSessionId }).from(taskTerminalSessions).where(eq(taskTerminalSessions.id, next)).limit(1);
      if (!row) break;
      links.push({ id: row.id, account: row.account });
      next = row.previous;
    }
    return links;
  }
}

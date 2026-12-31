import type { SessionPrincipal } from "../../../context";
import type { RepositoryAccessService } from "./repositoryAccessService";

const READ_CHECK_TTL_MS = 10_000;

export class ReadAccessGate {
  private readonly checks = new Map<string, { expiresAt: number; archived: boolean }>();

  constructor(private readonly repositories: Pick<RepositoryAccessService, "requireRead">, private readonly now: () => number = Date.now) {}

  async require(actor: SessionPrincipal, projectId: string) {
    const key = `${actor.userId}:${projectId}`;
    const current = this.now();
    const cached = this.checks.get(key);
    if (cached && cached.expiresAt > current) return { archived: cached.archived };
    const repository = await this.repositories.requireRead(actor, projectId);
    this.dropExpired(current);
    const result = { archived: Boolean(repository?.archived) };
    this.checks.set(key, { expiresAt: current + READ_CHECK_TTL_MS, ...result });
    return result;
  }

  private dropExpired(current: number) {
    for (const [key, check] of this.checks) {
      if (check.expiresAt <= current) this.checks.delete(key);
    }
  }
}

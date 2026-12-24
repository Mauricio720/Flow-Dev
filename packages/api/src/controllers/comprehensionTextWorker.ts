import { ComprehensionRunError, type ComprehensionTextGateway } from "../application/comprehension/comprehensionGateways";
import type { ComprehensionRegistry } from "../application/comprehension/comprehensionRegistry";
import { verifyExperience } from "../application/comprehension/verifyExperience";
import type { ComprehensionClaim } from "../application/database/dao/comprehensionWorkerDao";
import type { AgentSettingsService } from "../application/services/projects/agentSettingsService";
import { runComprehensionClaim, type ClaimRunDeps } from "./comprehensionClaimRun";
import type { ComprehensionFacts } from "./comprehensionWorkerEvents";

export type TextWorkerDeps = ClaimRunDeps & {
  registry: Pick<ComprehensionRegistry, "profile">;
  agents: Pick<AgentSettingsService, "resolve">;
  gateway: ComprehensionTextGateway;
  hostId: string;
};

type TextRun = { claim: ComprehensionClaim; signal: AbortSignal; facts: ComprehensionFacts };

const AGENT_KIND = "skill_human";

export class ComprehensionTextWorker {
  constructor(private readonly deps: TextWorkerDeps) {}

  async tick(shutdown?: AbortSignal) {
    await this.deps.claims.sweep();
    const claim = await this.deps.claims.claim({ hostId: this.deps.hostId, kind: "text" });
    if (!claim) return false;
    await runComprehensionClaim(this.deps, { claim, shutdown, work: (signal, facts) => this.generate({ claim, signal, facts }) });
    return true;
  }

  private async generate({ claim, signal, facts }: TextRun) {
    const profile = this.deps.registry.profile(claim.profile);
    const { choice, available } = await this.deps.agents.resolve(claim.projectId, AGENT_KIND);
    Object.assign(facts, { agent: choice.provider, model: choice.model });
    if (!available) throw new ComprehensionRunError("agent_unavailable");
    const content = await this.deps.gateway.generate({ choice, profile, files: claim.files, signal });
    const verified = verifyExperience({ content, files: claim.files, unread: claim.unread, roles: profile.roles.map((role) => role.id) });
    if (verified.kind === "low_fidelity") {
      Object.assign(facts, { units: verified.requiredUnits, discarded: verified.discardedUnits });
      throw new ComprehensionRunError("low_fidelity");
    }
    if (verified.kind === "empty") throw new ComprehensionRunError("invalid_output");
    Object.assign(facts, { units: verified.content.units.length, discarded: verified.report.discardedUnits, uncovered: verified.report.uncovered.length });
    const saved = await this.deps.claims.completeText(claim, { content: verified.content, report: verified.report, agent: choice.provider, model: choice.model, effort: choice.effort });
    return saved ? "ready" : "stale";
  }
}

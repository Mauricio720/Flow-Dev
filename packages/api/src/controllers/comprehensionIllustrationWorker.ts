import type { ComprehensionImageGateway } from "../application/comprehension/comprehensionGateways";
import { moduleIdentity } from "../application/comprehension/composition/illustrationIdentity";
import { illustrationModules, readableExperience } from "../application/comprehension/readableExperience";
import type { ComprehensionDao } from "../application/database/dao/comprehensionDao";
import type { ComprehensionClaim } from "../application/database/dao/comprehensionWorkerDao";
import { runComprehensionClaim, type ClaimRunDeps } from "./comprehensionClaimRun";
import type { ComprehensionFacts } from "./comprehensionWorkerEvents";

export type IllustrationWorkerDeps = ClaimRunDeps & {
  experiences: Pick<ComprehensionDao, "findById">;
  gateway: ComprehensionImageGateway;
  hostId: string;
};

type IllustrationRun = { claim: ComprehensionClaim; signal: AbortSignal; facts: ComprehensionFacts };

export class ComprehensionIllustrationWorker {
  constructor(private readonly deps: IllustrationWorkerDeps) {}

  async tick(shutdown?: AbortSignal) {
    const claim = await this.deps.claims.claim({ hostId: this.deps.hostId, kind: "illustration" });
    if (!claim) return false;
    await runComprehensionClaim(this.deps, { claim, shutdown, work: (signal, facts) => this.draw({ claim, signal, facts }) });
    return true;
  }

  private async draw({ claim, signal, facts }: IllustrationRun) {
    const found = await this.illustrationModule(claim);
    if (!found) {
      await this.deps.claims.discard(claim);
      return "cancelled";
    }
    const { choice } = this.deps.gateway;
    Object.assign(facts, { agent: choice.provider, model: choice.model });
    const image = await this.deps.gateway.draw({ purpose: found.module.purpose, scene: found.module.scene, signal });
    const identity = moduleIdentity(found.sourceHash, found.module, choice);
    const saved = await this.deps.claims.completeIllustration(claim, { ...image, identity });
    return saved ? "ready" : "stale";
  }

  private async illustrationModule(claim: ComprehensionClaim) {
    const experience = await this.deps.experiences.findById(claim.experienceId);
    const content = experience ? readableExperience(experience)?.content : null;
    const module = content ? illustrationModules(content).find((item) => item.key === claim.illustrationKey) : null;
    return experience && module ? { module, sourceHash: experience.sourceHash } : null;
  }
}

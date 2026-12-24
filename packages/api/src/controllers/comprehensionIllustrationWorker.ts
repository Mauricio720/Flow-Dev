import type { ComprehensionImageGateway } from "../application/comprehension/comprehensionGateways";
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
    const block = await this.illustrationBlock(claim);
    if (!block) {
      await this.deps.claims.discard(claim);
      return "cancelled";
    }
    const { provider, model } = this.deps.gateway.choice;
    Object.assign(facts, { agent: provider, model });
    const image = await this.deps.gateway.draw({ purpose: block.purpose, scene: block.scene, signal });
    const saved = await this.deps.claims.completeIllustration(claim, image);
    return saved ? "ready" : "stale";
  }

  private async illustrationBlock(claim: ComprehensionClaim) {
    const experience = await this.deps.experiences.findById(claim.experienceId);
    return experience?.content?.blocks.flatMap((block) => block.type === "illustration" && block.key === claim.illustrationKey ? [block] : [])[0] ?? null;
  }
}

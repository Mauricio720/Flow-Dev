import { ComprehensionRunError, type ComprehensionTextGateway } from "../application/comprehension/comprehensionGateways";
import type { ComprehensionRegistry } from "../application/comprehension/comprehensionRegistry";
import { moduleIdentity } from "../application/comprehension/composition/illustrationIdentity";
import { CONTRACT_VERSION } from "../application/comprehension/experienceContent";
import { illustrationModules } from "../application/comprehension/readableExperience";
import { reusableReading } from "../application/comprehension/reusableReading";
import type { ComprehensionClaim, StoredKnowledge } from "../application/database/dao/comprehensionWorkerDao";
import { ComprehensionPipeline, type CompositionResult } from "../application/services/comprehension/comprehensionPipeline";
import type { AgentSettingsService } from "../application/services/projects/agentSettingsService";
import { runComprehensionClaim, type ClaimRunDeps } from "./comprehensionClaimRun";
import { compositionFacts, countingCompositions, timedStage } from "./comprehensionStageFacts";
import type { ComprehensionFacts } from "./comprehensionWorkerEvents";

export type TextWorkerDeps = ClaimRunDeps & {
  registry: Pick<ComprehensionRegistry, "profile">;
  agents: Pick<AgentSettingsService, "resolve">;
  gateway: ComprehensionTextGateway;
  hostId: string;
};

type TextRun = { claim: ComprehensionClaim; signal: AbortSignal; facts: ComprehensionFacts };
type ReadInput = Parameters<ComprehensionPipeline["read"]>[0];
type StageRun = TextRun & { pipeline: ComprehensionPipeline; input: ReadInput };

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

  private async generate(run: TextRun) {
    const { claim, signal, facts } = run;
    const profile = this.deps.registry.profile(claim.profile);
    const { choice, available } = await this.deps.agents.resolve(claim.projectId, AGENT_KIND);
    Object.assign(facts, { agent: choice.provider, model: choice.model });
    if (!available) throw new ComprehensionRunError("agent_unavailable");
    const input = { choice, profile, files: claim.files, unread: claim.unread, signal };
    const pipeline = new ComprehensionPipeline(countingCompositions(this.deps.gateway, facts));
    return this.runStages({ ...run, pipeline, input });
  }

  private async runStages(stage: StageRun) {
    const { claim, facts, pipeline, input } = stage;
    const reused = reusableReading(claim.knowledge, input.profile);
    facts.reusedReading = Boolean(reused);
    const reading = reused ?? await timedStage(facts, "reading", () => this.read(stage));
    if (!reading || !await this.deps.claims.beginStage(claim, "composing")) return "stale";
    Object.assign(facts, { units: reading.units.length, discarded: reading.report.discardedUnits, uncovered: reading.report.uncovered.length });
    const composed = await timedStage(facts, "composing", () => pipeline.compose({ ...input, reading }));
    const saved = await this.save(stage, composed);
    Object.assign(facts, compositionFacts(composed), saved);
    return saved ? "ready" : "stale";
  }

  private async read({ claim, pipeline, input }: StageRun) {
    if (!await this.deps.claims.beginStage(claim, "reading")) return null;
    const reading = await pipeline.read(input);
    const knowledge: StoredKnowledge = { version: CONTRACT_VERSION, ...reading, choice: input.choice, roles: input.profile.roles.map(({ id }) => id) };
    if (!await this.deps.claims.saveKnowledge(claim, knowledge)) return null;
    claim.knowledge = knowledge;
    return knowledge;
  }

  private save({ claim, input }: StageRun, { content, report }: CompositionResult) {
    const { provider, model, effort } = input.choice;
    const identities = Object.fromEntries(illustrationModules(content).map((module) => [module.key, moduleIdentity(claim.sourceHash, module)]));
    return this.deps.claims.completeText(claim, { content, report, agent: provider, model, effort, identities });
  }
}

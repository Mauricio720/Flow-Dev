import type { AgentChoice } from "../../agents/agentTypes";
import type { ComprehensionProfile, SourceFile, UnreadReference } from "../../comprehension/comprehensionSource";
import { ComprehensionRunError, type ComprehensionTextGateway } from "../../comprehension/comprehensionGateways";
import type { ExperienceContentV2 } from "../../comprehension/contract/content";
import type { ExperienceReportV2 } from "../../comprehension/contract/report";
import type { UnitV2 } from "../../comprehension/contract/unit";
import { verifyReading } from "../../comprehension/reading/verifyReading";
import { verifyComposition } from "../../comprehension/composition/verifyComposition";

export type Reading = { units: UnitV2[]; report: ExperienceReportV2 };
export type CompositionResult = { content: ExperienceContentV2; report: ExperienceReportV2; attempts: number };
type ReadInput = { choice: AgentChoice; profile: ComprehensionProfile; files: SourceFile[]; unread: UnreadReference[]; signal: AbortSignal };
type ComposeInput = ReadInput & { reading: Reading };

export class ComprehensionPipeline {
  constructor(private readonly gateway: ComprehensionTextGateway) {}

  async read(input: ReadInput): Promise<Reading> {
    const units = await this.gateway.read(input);
    const checked = verifyReading({ units, files: input.files, unread: input.unread, roles: input.profile.roles.map((role) => role.id), reportsState: input.profile.reportsState });
    if (checked.kind === "low_fidelity") throw new ComprehensionRunError("low_fidelity", undefined, { units: checked.requiredUnits, discarded: checked.discardedUnits });
    if (checked.kind === "empty") throw new ComprehensionRunError("invalid_output");
    return { units: checked.units, report: checked.report };
  }

  async compose(input: ComposeInput): Promise<CompositionResult> {
    const first = await this.composeOnce(input, []);
    if (first.kind === "accepted") return { ...first, attempts: 1 };
    const second = await this.composeOnce(input, first.refusals);
    if (second.kind === "accepted") return { ...second, attempts: 2 };
    throw new ComprehensionRunError("composition_invalid", undefined, { units: input.reading.units.length, discarded: input.reading.report.discardedUnits, attempts: 2, discardedReasons: second.discardedReasons, refusals: second.refusals });
  }

  private async composeOnce(input: ComposeInput, refusals: string[]) {
    const output = await this.gateway.compose({ choice: input.choice, profile: input.profile, files: input.files, units: input.reading.units, report: input.reading.report, refusals, signal: input.signal });
    return verifyComposition({ output, units: input.reading.units, report: input.reading.report, files: input.files, profile: input.profile });
  }
}

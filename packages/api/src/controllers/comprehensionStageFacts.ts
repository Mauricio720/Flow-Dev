import type { ComprehensionTextGateway } from "../application/comprehension/comprehensionGateways";
import type { RequestStage } from "../application/comprehension/comprehensionViews";
import type { CompositionResult } from "../application/services/comprehension/comprehensionPipeline";
import type { ComprehensionFacts } from "./comprehensionWorkerEvents";

export async function timedStage<Result>(facts: ComprehensionFacts, stage: RequestStage, work: () => Promise<Result>) {
  const startedAt = Date.now();
  facts.stage = stage;
  try {
    return await work();
  } finally {
    facts.stageMs = { ...facts.stageMs, [stage]: Date.now() - startedAt };
  }
}

export function countingCompositions(gateway: ComprehensionTextGateway, facts: ComprehensionFacts): ComprehensionTextGateway {
  return {
    read: (input) => gateway.read(input),
    compose: (input) => {
      facts.compositions = (facts.compositions ?? 0) + 1;
      return gateway.compose(input);
    },
  };
}

export function compositionFacts({ content, report }: CompositionResult) {
  const modules = content.sections.flatMap((section) => section.modules.map((module) => module.type));
  return { modules: countBy(modules), discardedModules: countBy(report.discardedModules.map((module) => module.reason)) };
}

export function countBy(values: string[]) {
  return values.reduce<Record<string, number>>((counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }), {});
}

import type { ComprehensionImageGateway, ComprehensionTextGateway } from "../../comprehension/comprehensionGateways";
import { ComprehensionRunError } from "../../comprehension/comprehensionGateways";
import { ComprehensionPipeline } from "./comprehensionPipeline";
import type { AgentChoice } from "../../agents/agentTypes";
import type { ExampleSource } from "../../comprehension/examples/exampleTypes";
import type { ExperienceContentV2 } from "../../comprehension/contract/content";
import type { ExperienceReportV2 } from "../../comprehension/contract/report";

type GenerateExampleInput = { root: string; id: string; choice: AgentChoice; images: boolean };
type ExampleFilesInput = { root: string; id: string; source: ExampleSource["files"]; content: ExperienceContentV2; report: ExperienceReportV2; meta: Record<string, unknown>; images: Record<string, Uint8Array> };
type ExampleServiceDeps = { loadSource(root: string, id: string): Promise<ExampleSource | null>; writeFiles(input: ExampleFilesInput): Promise<void>; text: ComprehensionTextGateway; image?: ComprehensionImageGateway; now?: () => Date };

export class ComprehensionExampleService {
  constructor(private readonly deps: ExampleServiceDeps) {}

  async generate(input: GenerateExampleInput) {
    const source = await this.deps.loadSource(input.root, input.id);
    if (!source) throw new Error("Exemplo ou fonte não encontrado.");
    const pipeline = new ComprehensionPipeline(this.deps.text);
    const signal = new AbortController().signal;
    const request = { choice: input.choice, profile: source.profile, files: source.files, unread: source.unread, signal };
    const reading = await pipeline.read(request);
    const composition = await pipeline.compose({ ...request, reading });
    const images = input.images ? await generateImages(this.deps.image, composition.content, signal) : {};
    const meta = { id: input.id, document: source.example.path, commit: source.commit, agent: input.choice.provider, model: input.choice.model, effort: input.choice.effort, generatedAt: (this.deps.now ?? (() => new Date()))().toISOString(), hasProductEntry: source.example.hasProductEntry, attempts: composition.attempts, modulesByType: moduleCounts(composition.content) };
    await this.deps.writeFiles({ root: input.root, id: input.id, source: source.files, content: composition.content, report: composition.report, meta, images });
    return meta;
  }
}

async function generateImages(image: ComprehensionImageGateway | undefined, content: ExperienceContentV2, signal: AbortSignal) {
  const illustrations = content.sections.flatMap((section) => section.modules.filter((module) => module.type === "illustration"));
  if (illustrations.length && !image) throw new ComprehensionRunError("image_missing");
  const results: Record<string, Uint8Array> = {};
  for (const illustration of illustrations) results[illustration.key] = (await image!.draw({ purpose: illustration.purpose, scene: illustration.scene, signal })).png;
  return results;
}

function moduleCounts(content: ExperienceContentV2) {
  return content.sections.flatMap((section) => section.modules).reduce<Record<string, number>>((counts, module) => ({ ...counts, [module.type]: (counts[module.type] ?? 0) + 1 }), {});
}

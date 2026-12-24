import { CONTRACT_VERSION, type ExperienceContent } from "../../comprehension/experienceContent";
import type { ExperienceView, IllustrationView } from "../../comprehension/comprehensionViews";
import type { StoredExperience } from "../../database/dao/comprehensionDao";
import type { ComprehensionDeps } from "./comprehensionContext";
import { requestView } from "./comprehensionRequestView";

export async function experienceView(deps: ComprehensionDeps, experience: StoredExperience, outdated: boolean): Promise<ExperienceView> {
  const readable = experience.contractVersion === CONTRACT_VERSION;
  const content = readable ? experience.content : null;
  const illustrations = content ? await illustrationViews(deps, experience.id, content) : [];
  return { id: experience.id, outdated, readable, content, report: readable ? experience.report : null, files: experience.sourceFiles.files, generatedAt: experience.generatedAt!.toISOString(), illustrations };
}

export function illustrationKeys(content: ExperienceContent) {
  return content.blocks.flatMap((block) => block.type === "illustration" ? [block.key] : []);
}

async function illustrationViews(deps: ComprehensionDeps, experienceId: string, content: ExperienceContent): Promise<IllustrationView[]> {
  const [images, requests] = await Promise.all([deps.images.list(experienceId), deps.dao.latestRequests(experienceId)]);
  return Promise.all(illustrationKeys(content).map(async (key) => {
    const image = images.find((item) => item.illustrationKey === key);
    const request = requests.find((item) => item.kind === "illustration" && item.illustrationKey === key);
    return { key, imageId: image?.id ?? null, altText: image?.altText ?? null, request: request ? await requestView(deps, request) : null };
  }));
}

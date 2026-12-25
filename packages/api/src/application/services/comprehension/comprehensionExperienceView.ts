import { literalPanes } from "../../comprehension/composition/literalPanes";
import type { ExperienceContentV2 } from "../../comprehension/contract";
import type { ExperienceView, IllustrationView } from "../../comprehension/comprehensionViews";
import { illustrationModules, readableExperience } from "../../comprehension/readableExperience";
import type { StoredExperience } from "../../database/dao/comprehensionDao";
import type { ComprehensionDeps } from "./comprehensionContext";
import { requestView } from "./comprehensionRequestView";

export async function experienceView(deps: ComprehensionDeps, experience: StoredExperience, outdated: boolean): Promise<ExperienceView> {
  const readable = readableExperience(experience);
  const content = readable?.content ?? null;
  const files = experience.sourceFiles.files;
  const illustrations = content ? await illustrationViews(deps, experience.id, content) : [];
  return {
    id: experience.id, outdated, readable: Boolean(readable), content, report: readable?.report ?? null, origin: readable?.origin ?? null,
    literalPanes: content ? literalPanes(content, files) : [], files, generatedAt: experience.generatedAt!.toISOString(), illustrations,
  };
}

async function illustrationViews(deps: ComprehensionDeps, experienceId: string, content: ExperienceContentV2): Promise<IllustrationView[]> {
  const [images, requests] = await Promise.all([deps.images.list(experienceId), deps.dao.latestRequests(experienceId)]);
  return Promise.all(illustrationModules(content).map(async ({ key }) => {
    const image = images.find((item) => item.illustrationKey === key);
    const request = requests.find((item) => item.kind === "illustration" && item.illustrationKey === key);
    return { key, imageId: image?.id ?? null, altText: image?.altText ?? null, request: request ? await requestView(deps, request) : null };
  }));
}

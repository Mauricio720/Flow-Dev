import type { SessionPrincipal } from "../../../context";
import { comprehensionItemState } from "../../comprehension/comprehensionItemState";
import type { ComprehensionDao, StoredItemState } from "../../database/dao/comprehensionDao";
import type { GuideType } from "./guideTypes";
import type { GuideItem } from "./projectGuideCatalog";
import { PROJECT_GUIDE_SOURCE_TYPE, type ProjectGuideSource } from "./projectGuideSource";

const GROUP_ORDER: GuideType[] = ["instruction", "rule", "skill"];

export type SkillHumanCatalog = Awaited<ReturnType<SkillHumanCatalogService["catalog"]>>;

export class SkillHumanCatalogService {
  constructor(private readonly source: Pick<ProjectGuideSource, "catalogOf">, private readonly dao: Pick<ComprehensionDao, "states">) {}

  async catalog(actor: SessionPrincipal, projectId: string) {
    const catalog = await this.source.catalogOf(actor, projectId);
    if (catalog.kind !== "ready") return catalog;
    const items = catalog.items.map((item) => ({ ref: item.ref, profile: item.type, sourceHash: item.sourceHash }));
    const states = await this.dao.states({ projectId, userId: actor.userId, sourceType: PROJECT_GUIDE_SOURCE_TYPE, items });
    const listed = catalog.items.map((item, index) => ({ type: item.type, view: catalogItem(item, states[index]!) }));
    return { kind: "ready" as const, groups: GROUP_ORDER.map((type) => ({ type, items: listed.filter((entry) => entry.type === type).map((entry) => entry.view) })) };
  }
}

function catalogItem(item: GuideItem, stored: StoredItemState) {
  const { ref, name, description, paths, otherVersions, bundle } = item;
  const state = comprehensionItemState(accessible(stored), stored.request);
  const requestActive = stored.request?.state === "queued" || stored.request?.state === "running";
  return { ref, name, description, paths, otherVersions, blocked: bundle.blocked, state, requestActive };
}

function accessible({ current, openedId }: StoredItemState) {
  if (current?.generated) return { outdated: false };
  return openedId ? { outdated: true } : null;
}

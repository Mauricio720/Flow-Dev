import { comprehensionItemState } from "../../comprehension/comprehensionItemState";
import { isAutomaticSource } from "../../comprehension/automaticSources";
import type { ComprehensionView, SourceView } from "../../comprehension/comprehensionViews";
import { isOldFormat } from "../../comprehension/oldFormat";
import { readableExperience } from "../../comprehension/readableExperience";
import type { StoredExperience } from "../../database/dao/comprehensionDao";
import type { SessionPrincipal } from "../../../context";
import { resolveSource, type ComprehensionDeps, type ResolvedSource, type SourceInput } from "./comprehensionContext";
import { experienceView } from "./comprehensionExperienceView";
import { requestView } from "./comprehensionRequestView";

type ShownInput = { actor: SessionPrincipal; input: SourceInput; current: StoredExperience | null };

const PARTIAL_ORIGIN = "partial";
const VISIBLE_STATES = ["queued", "running", "failed"];

export async function buildView(deps: ComprehensionDeps, actor: SessionPrincipal, input: SourceInput): Promise<ComprehensionView> {
  const source = await resolveSource(deps, actor, input);
  const current = source.key ? await deps.dao.findByKey(source.key) : null;
  const shown = await shownExperience(deps, { actor, input, current });
  const request = current ? await textRequest(deps, current.id) : null;
  const outdated = shown !== null && shown.id !== current?.id;
  const experience = shown ? await experienceView(deps, shown, outdated) : null;
  const oldFormat = isAutomaticSource(input.sourceType) && shown !== null && !outdated && isOldFormat(shown, source.profile);
  return { source: sourceView(source), state: comprehensionItemState(experience, request), experience, oldFormat, request: request ? await requestView(deps, request) : null };
}

async function shownExperience(deps: ComprehensionDeps, { actor, input, current }: ShownInput) {
  const opening = { userId: actor.userId, projectId: input.projectId, sourceType: input.sourceType, sourceRef: input.ref };
  const opened = await deps.dao.lastOpened(opening);
  const shown = isAutomaticSource(input.sourceType) ? await sharedExperience(deps, input, current) : current;
  if (shown?.content) {
    if (opened?.id !== shown.id) await deps.dao.recordOpening(opening, shown.id);
    return shown;
  }
  return opened?.content ? opened : null;
}

async function sharedExperience(deps: ComprehensionDeps, input: SourceInput, current: StoredExperience | null) {
  if (current?.content && readableExperience(current)?.origin !== PARTIAL_ORIGIN) return current;
  const previous = await deps.dao.latestGenerated({ projectId: input.projectId, sourceType: input.sourceType, sourceRef: input.ref });
  return previous ?? current;
}

async function textRequest(deps: ComprehensionDeps, experienceId: string) {
  const latest = (await deps.dao.latestRequests(experienceId)).find((request) => request.kind === "text");
  return latest && VISIBLE_STATES.includes(latest.state) ? latest : null;
}

function sourceView({ bundle, profile }: ResolvedSource): SourceView {
  return { title: bundle.title, profile: { id: profile.id, roles: profile.roles }, files: bundle.files, unread: bundle.unread, relations: bundle.relations, blocked: bundle.blocked };
}

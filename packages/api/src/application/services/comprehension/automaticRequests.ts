import { isAutomaticSource } from "../../comprehension/automaticSources";
import { ComprehensionError } from "../../comprehension/comprehensionErrors";
import type { SessionPrincipal } from "../../../context";
import { resolveSource, textRequestOf, type ComprehensionDeps, type ResolvedSource, type SourceInput } from "./comprehensionContext";
import { isOldFormat } from "../../comprehension/oldFormat";
import { requestView } from "./comprehensionRequestView";

export async function ensureText(deps: ComprehensionDeps, actor: SessionPrincipal, input: SourceInput) {
  if (!isAutomaticSource(input.sourceType)) throw new ComprehensionError("source_unknown");
  const { bundle, key } = await resolveSource(deps, actor, input);
  if (!key) return null;
  const request = await deps.dao.enqueueMissingText(textRequestOf(deps, { key, bundle, input, requestedBy: actor.userId }));
  return request ? requestView(deps, request) : null;
}

export async function finishedAutomatically(deps: ComprehensionDeps, sourceType: string, { key, profile }: ResolvedSource) {
  if (!isAutomaticSource(sourceType) || !key) return null;
  const experience = await deps.dao.findByKey(key);
  if (!experience?.content || isOldFormat(experience, profile)) return null;
  const latest = (await deps.dao.latestRequests(experience.id)).find((request) => request.kind === "text");
  return latest?.state === "ready" ? latest : null;
}

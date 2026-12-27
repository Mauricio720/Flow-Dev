import { ComprehensionError } from "../../comprehension/comprehensionErrors";
import { illustrationModules, readableExperience } from "../../comprehension/readableExperience";
import type { StoredExperience, StoredRequest } from "../../database/dao/comprehensionDao";
import type { SessionPrincipal } from "../../../context";
import { finishedAutomatically } from "./automaticRequests";
import { resolveSource, textRequestOf, type ComprehensionDeps, type ResolvedSource, type SourceInput } from "./comprehensionContext";
import { requestView } from "./comprehensionRequestView";

export type CancelInput = SourceInput & { requestId: string };
export type RedoInput = { projectId: string; experienceId: string; key: string };
type Cancellation = { actor: SessionPrincipal; projectId: string; source: ResolvedSource; request: StoredRequest; experience: StoredExperience };

const AGENT_KIND = "skill_human";

export async function generateText(deps: ComprehensionDeps, actor: SessionPrincipal, input: SourceInput) {
  const source = await resolveSource(deps, actor, input);
  const key = requireGeneratable(source);
  const finished = await finishedAutomatically(deps, input.sourceType, source);
  if (finished) return requestView(deps, finished);
  const agent = await deps.agents.resolve(input.projectId, AGENT_KIND);
  if (!agent.available) throw new ComprehensionError("agent_settings_invalid");
  const request = await deps.dao.enqueueText(textRequestOf(deps, { key, bundle: source.bundle, input, requestedBy: actor.userId }));
  return requestView(deps, request);
}

export async function cancelRequest(deps: ComprehensionDeps, actor: SessionPrincipal, input: CancelInput) {
  const source = await resolveSource(deps, actor, input);
  const request = await deps.dao.findRequest(input.requestId);
  const experience = request ? await deps.dao.findById(request.experienceId) : null;
  if (!request || !experience || !mayCancel({ actor, projectId: input.projectId, source, request, experience })) throw new ComprehensionError("experience_forbidden");
  const cancelled = await deps.dao.cancelQueued(request.id);
  if (!cancelled) throw new ComprehensionError("request_not_queued");
  return requestView(deps, cancelled);
}

export async function redoIllustration(deps: ComprehensionDeps, actor: SessionPrincipal, input: RedoInput) {
  await deps.projects.requireProject(actor, input.projectId);
  const [experience, opening] = await Promise.all([deps.dao.findById(input.experienceId), deps.dao.findOpening(actor.userId, input.experienceId)]);
  const content = experience?.projectId === input.projectId ? readableExperience(experience)?.content : null;
  const drawable = content && illustrationModules(content).some((module) => module.key === input.key);
  if (!drawable || !opening) throw new ComprehensionError("experience_forbidden");
  await deps.registry.source(opening.sourceType).authorize?.(actor, { projectId: input.projectId, ref: opening.sourceRef });
  const request = await deps.dao.enqueueIllustration({ experienceId: input.experienceId, sourceType: opening.sourceType, sourceRef: opening.sourceRef, illustrationKey: input.key, hostId: deps.hostId, requestedBy: actor.userId });
  return requestView(deps, request);
}

function requireGeneratable({ bundle, key }: ResolvedSource) {
  if (bundle.blocked === "too_large") throw new ComprehensionError("source_too_large");
  if (!key) throw new ComprehensionError("source_empty");
  return key;
}

function mayCancel({ actor, projectId, source, request, experience }: Cancellation) {
  if (experience.projectId !== projectId) return false;
  if (request.requestedBy === actor.userId) return true;
  return source.key?.sourceHash === experience.sourceHash && source.key.profile === experience.profile;
}

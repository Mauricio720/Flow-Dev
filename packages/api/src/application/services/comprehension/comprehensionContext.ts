import type { ComprehensionRegistry } from "../../comprehension/comprehensionRegistry";
import type { SourceBundle } from "../../comprehension/comprehensionSource";
import { sourceHash } from "../../comprehension/sourceHash";
import { CONTRACT_VERSION } from "../../comprehension/experienceContent";
import type { ComprehensionDao, ExperienceKey, NewTextRequest } from "../../database/dao/comprehensionDao";
import type { ComprehensionImageDao } from "../../database/dao/comprehensionImageDao";
import type { ProjectAccessService } from "../access/projectAccessService";
import type { AgentSettingsService } from "../projects/agentSettingsService";
import type { SessionPrincipal } from "../../../context";

export type SourceInput = { projectId: string; sourceType: string; ref: string };

export type ComprehensionDeps = {
  registry: ComprehensionRegistry;
  dao: ComprehensionDao;
  images: Pick<ComprehensionImageDao, "list">;
  agents: Pick<AgentSettingsService, "resolve">;
  projects: Pick<ProjectAccessService, "requireProject">;
  hostId: string;
  now: () => Date;
};

export async function resolveSource(deps: ComprehensionDeps, actor: SessionPrincipal, input: SourceInput) {
  const bundle = await deps.registry.source(input.sourceType).resolve(actor, { projectId: input.projectId, ref: input.ref });
  const profile = deps.registry.profile(bundle.profile);
  return { bundle, profile, key: experienceKey(input.projectId, bundle) };
}

export function experienceKey(projectId: string, bundle: SourceBundle) {
  if (bundle.blocked || !bundle.files.length) return null;
  return { projectId, profile: bundle.profile, sourceHash: sourceHash(bundle.files, bundle.scope) };
}

type TextRequestInput = { key: ExperienceKey; bundle: SourceBundle; input: SourceInput; requestedBy: string | null };

export function textRequestOf(deps: Pick<ComprehensionDeps, "hostId">, { key, bundle, input, requestedBy }: TextRequestInput): NewTextRequest {
  const { files, unread } = bundle;
  return { ...key, contractVersion: CONTRACT_VERSION, files, unread, sourceType: input.sourceType, sourceRef: input.ref, hostId: deps.hostId, requestedBy };
}

export type ResolvedSource = Awaited<ReturnType<typeof resolveSource>>;

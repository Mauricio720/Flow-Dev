import type { ComprehensionRegistry } from "../../comprehension/comprehensionRegistry";
import { sourceHash } from "../../comprehension/sourceHash";
import type { ComprehensionDao } from "../../database/dao/comprehensionDao";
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
  const key = bundle.blocked || !bundle.files.length ? null : { projectId: input.projectId, profile: profile.id, sourceHash: sourceHash(bundle.files) };
  return { bundle, profile, key };
}

export type ResolvedSource = Awaited<ReturnType<typeof resolveSource>>;

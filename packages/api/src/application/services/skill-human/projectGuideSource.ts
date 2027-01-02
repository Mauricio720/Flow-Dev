import { Buffer } from "node:buffer";
import type { SessionPrincipal } from "../../../context";
import { ComprehensionError } from "../../comprehension/comprehensionErrors";
import type { ComprehensionSource } from "../../comprehension/comprehensionSource";
import type { ProjectAccessService } from "../access/projectAccessService";
import type { VerifiedCheckoutReader } from "../projects/verifiedCheckoutReader";
import { TaskError } from "../tasks/taskErrors";
import { repositoryOf } from "../projects/localCheckoutService";
import { ProjectGuideCatalog, type GuideItem } from "./projectGuideCatalog";

export const PROJECT_GUIDE_SOURCE_TYPE = "project-guide";

export class ProjectGuideSource implements ComprehensionSource {
  readonly type = PROJECT_GUIDE_SOURCE_TYPE;

  constructor(private readonly access: ProjectAccessService, private readonly checkouts: VerifiedCheckoutReader, private readonly catalog: ProjectGuideCatalog) {}

  async catalogOf(actor: SessionPrincipal, projectId: string) {
    const project = await this.access.requireProject(actor, projectId);
    try {
      const checkout = await this.checkouts.require({ userId: actor.userId, projectId, repository: repositoryOf(project) });
      const [items, specs] = await Promise.all([this.catalog.items(checkout.path), this.catalog.specs(checkout.path)]);
      return { kind: "ready" as const, items, specs };
    } catch (error) {
      if (error instanceof TaskError && (error.reason === "checkout_missing" || error.reason === "checkout_invalid")) return { kind: error.reason };
      throw error;
    }
  }

  async list(actor: SessionPrincipal, projectId: string) {
    const catalog = await this.catalogOf(actor, projectId);
    if (catalog.kind !== "ready") throw new ComprehensionError("source_forbidden");
    return catalog.items;
  }

  async resolve(actor: SessionPrincipal, input: { projectId: string; ref: string }) {
    const item = findItem(await this.list(actor, input.projectId), input.ref);
    if (!item) throw new ComprehensionError("source_missing");
    return item.bundle;
  }
}

function findItem(items: GuideItem[], ref: string) {
  return items.find((item) => item.ref === ref || item.paths.some((path) => path === decodeRef(ref))) ?? null;
}

function decodeRef(ref: string) {
  try { return Buffer.from(ref, "base64url").toString("utf8"); } catch { return ""; }
}

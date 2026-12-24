import { mapComprehensionError } from "../controllers/comprehensionErrorMapper";
import type { SkillHumanController } from "../controllers/skillHumanController";
import { createProductionSkillHumanController } from "../infra/comprehensionComposition";
import { skillHumanCatalogInputSchema } from "../schemas/skillHuman";
import { protectedProcedure, router } from "../trpc";
import { lazyController } from "./lazyController";

export function createSkillHumanRouter(provided?: SkillHumanController) {
  const controller = lazyController(provided, createProductionSkillHumanController);
  return router({
    catalog: protectedProcedure.input(skillHumanCatalogInputSchema).query(({ ctx, input }) => controller().catalog(ctx.principal, input.projectId).catch(mapComprehensionError)),
  });
}

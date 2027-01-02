import type { MapGuidesController } from "../controllers/mapGuidesController";
import { mapTaskError } from "../controllers/taskErrorMapper";
import { mapGuidesAddSchema, mapGuidesByEntitySchema, mapGuidesOptionsSchema, mapGuidesRemoveSchema } from "../schemas/mapGuides";
import { protectedProcedure, router } from "../trpc";
import { lazyController } from "./lazyController";
import { createProductionMapGuidesController } from "../infra/mapGuidesComposition";

export function createMapGuidesRouter(provided?: MapGuidesController) {
  const controller = lazyController(provided, createProductionMapGuidesController);
  const call = <T>(work: () => Promise<T>) => work().catch(mapTaskError);
  return router({
    byEntity: protectedProcedure.input(mapGuidesByEntitySchema).query(({ ctx, input }) => call(() => controller().byEntity(ctx.principal, input))),
    options: protectedProcedure.input(mapGuidesOptionsSchema).query(({ ctx, input }) => call(() => controller().options(ctx.principal, input))),
    add: protectedProcedure.input(mapGuidesAddSchema).mutation(({ ctx, input }) => call(() => controller().add(ctx.principal, input))),
    remove: protectedProcedure.input(mapGuidesRemoveSchema).mutation(({ ctx, input }) => call(() => controller().remove(ctx.principal, input))),
  });
}

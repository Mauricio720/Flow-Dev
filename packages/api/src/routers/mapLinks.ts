import type { MapLinksController } from "../controllers/mapLinksController";
import { mapTaskError } from "../controllers/taskErrorMapper";
import { mapLinksAddSchema, mapLinksByItemSchema, mapLinksByTaskSchema, mapLinksRemoveSchema, mapLinksUpdateSchema } from "../schemas/mapLinks";
import { protectedProcedure, router } from "../trpc";
import { lazyController } from "./lazyController";
import { createProductionMapLinksController } from "../infra/mapLinksComposition";

export function createMapLinksRouter(provided?: MapLinksController) {
  const controller = lazyController(provided, createProductionMapLinksController);
  const call = <T>(work: () => Promise<T>) => work().catch(mapTaskError);
  return router({
    byTask: protectedProcedure.input(mapLinksByTaskSchema).query(({ ctx, input }) => call(() => controller().byTask(ctx.principal, input))),
    byItem: protectedProcedure.input(mapLinksByItemSchema).query(({ ctx, input }) => call(() => controller().byItem(ctx.principal, input))),
    add: protectedProcedure.input(mapLinksAddSchema).mutation(({ ctx, input }) => call(() => controller().add(ctx.principal, input))),
    update: protectedProcedure.input(mapLinksUpdateSchema).mutation(({ ctx, input }) => call(() => controller().update(ctx.principal, input))),
    remove: protectedProcedure.input(mapLinksRemoveSchema).mutation(({ ctx, input }) => call(() => controller().remove(ctx.principal, input))),
  });
}

import type { MapContextController } from "../controllers/mapContextController";
import { mapTaskError } from "../controllers/taskErrorMapper";
import { mapContextByTaskSchema, mapContextContentSchema } from "../schemas/mapContext";
import { protectedProcedure, router } from "../trpc";
import { lazyController } from "./lazyController";
import { createProductionMapContextController } from "../infra/mapContextComposition";

export function createMapContextRouter(provided?: MapContextController) {
  const controller = lazyController(provided, createProductionMapContextController);
  const call = <T>(work: () => Promise<T>) => work().catch(mapTaskError);
  return router({
    byTask: protectedProcedure.input(mapContextByTaskSchema).query(({ ctx, input }) => call(() => controller().byTask(ctx.principal, input))),
    content: protectedProcedure.input(mapContextContentSchema).query(({ ctx, input }) => call(() => controller().content(ctx.principal, input))),
  });
}

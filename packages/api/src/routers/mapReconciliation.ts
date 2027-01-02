import type { MapReconciliationController } from "../controllers/mapReconciliationController";
import { mapTaskError } from "../controllers/taskErrorMapper";
import { mapReconciliationAdjustSchema, mapReconciliationConcludeSchema, mapReconciliationDecideSchema, mapReconciliationGetSchema, mapReconciliationRetrySchema } from "../schemas/mapReconciliation";
import { protectedProcedure, router } from "../trpc";
import { lazyController } from "./lazyController";
import { createProductionMapReconciliationController } from "../infra/mapReconciliationComposition";

export function createMapReconciliationRouter(provided?: MapReconciliationController) {
  const controller = lazyController(provided, createProductionMapReconciliationController);
  const call = <T>(work: () => Promise<T>) => work().catch(mapTaskError);
  return router({
    get: protectedProcedure.input(mapReconciliationGetSchema).query(({ ctx, input }) => call(() => controller().get(ctx.principal, input))),
    decide: protectedProcedure.input(mapReconciliationDecideSchema).mutation(({ ctx, input }) => call(() => controller().decide(ctx.principal, input))),
    adjust: protectedProcedure.input(mapReconciliationAdjustSchema).mutation(({ ctx, input }) => call(() => controller().adjust(ctx.principal, input))),
    retry: protectedProcedure.input(mapReconciliationRetrySchema).mutation(({ ctx, input }) => call(() => controller().retry(ctx.principal, input))),
    conclude: protectedProcedure.input(mapReconciliationConcludeSchema).mutation(({ ctx, input }) => call(() => controller().conclude(ctx.principal, input))),
  });
}

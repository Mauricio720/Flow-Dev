import { mapTaskError } from "../controllers/taskErrorMapper";
import type { RegressionCycleController } from "../controllers/regressionCycleController";
import { regressionContentInputSchema, regressionGetInputSchema, regressionRequestInputSchema, regressionStartInputSchema } from "../schemas/regression";
import { protectedProcedure, router } from "../trpc";

export function createRegressionRouter(controller: () => RegressionCycleController) {
  const call = <T>(operation: () => Promise<T>) => operation().catch(mapTaskError);
  return router({
    get: protectedProcedure.input(regressionGetInputSchema).query(({ ctx, input }) => call(() => controller().get(ctx.principal, input))),
    start: protectedProcedure.input(regressionStartInputSchema).mutation(({ ctx, input }) => call(() => controller().start(ctx.principal, input))),
    request: protectedProcedure.input(regressionRequestInputSchema).mutation(({ ctx, input }) => call(() => controller().request(ctx.principal, input))),
    content: protectedProcedure.input(regressionContentInputSchema).query(({ ctx, input }) => call(() => controller().content(ctx.principal, input))),
  });
}

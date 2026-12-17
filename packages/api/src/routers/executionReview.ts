import { mapTerminalError } from "../controllers/terminalErrorMapper";
import type { ExecutionReviewController } from "../controllers/executionReviewController";
import { executionReviewAcceptInputSchema, executionReviewGetInputSchema, executionReviewGuideInputSchema } from "../schemas/executionReview";
import { protectedProcedure, router } from "../trpc";

export function createExecutionReviewRouter(controller: () => ExecutionReviewController) {
  const call = <T>(operation: () => Promise<T>) => operation().catch(mapTerminalError);
  return router({
    get: protectedProcedure.input(executionReviewGetInputSchema).query(({ ctx, input }) => call(() => controller().get(ctx.principal, input))),
    accept: protectedProcedure.input(executionReviewAcceptInputSchema).mutation(({ ctx, input }) => call(() => controller().accept(ctx.principal, input))),
    guide: protectedProcedure.input(executionReviewGuideInputSchema).mutation(({ ctx, input }) => call(() => controller().guide(ctx.principal, input))),
  });
}

import { mapTaskError } from "../controllers/taskErrorMapper";
import type { QaCycleController } from "../controllers/qaCycleController";
import { qaBugsInputSchema, qaContentInputSchema, qaGetInputSchema, qaPlanInputSchema, qaRequestInputSchema, qaStartInputSchema } from "../schemas/qa";
import { protectedProcedure, router } from "../trpc";

export function createQaRouter(controller: () => QaCycleController) {
  const call = <T>(operation: () => Promise<T>) => operation().catch(mapTaskError);
  return router({
    get: protectedProcedure.input(qaGetInputSchema).query(({ ctx, input }) => call(() => controller().get(ctx.principal, input))),
    start: protectedProcedure.input(qaStartInputSchema).mutation(({ ctx, input }) => call(() => controller().start(ctx.principal, input))),
    request: protectedProcedure.input(qaRequestInputSchema).mutation(({ ctx, input }) => call(() => controller().request(ctx.principal, input))),
    content: protectedProcedure.input(qaContentInputSchema).query(({ ctx, input }) => call(() => controller().content(ctx.principal, input))),
    plan: protectedProcedure.input(qaPlanInputSchema).query(({ ctx, input }) => call(() => controller().plan(ctx.principal, input))),
    bugs: protectedProcedure.input(qaBugsInputSchema).query(({ ctx, input }) => call(() => controller().bugs(ctx.principal, input))),
  });
}

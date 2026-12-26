import { mapTaskError } from "../controllers/taskErrorMapper";
import type { AutomationController } from "../controllers/automationController";
import { automationChangeInputSchema, automationGetInputSchema, automationStartInputSchema, automationUpdateInputSchema } from "../schemas/automation";
import { protectedProcedure, router } from "../trpc";

export function createAutomationRouter(controller: () => AutomationController) {
  const call = <T>(operation: () => Promise<T>) => operation().catch(mapTaskError);
  return router({
    get: protectedProcedure.input(automationGetInputSchema).query(({ ctx, input }) => call(() => controller().get(ctx.principal, input))),
    start: protectedProcedure.input(automationStartInputSchema).mutation(({ ctx, input }) => call(() => controller().start(ctx.principal, input))),
    pause: protectedProcedure.input(automationChangeInputSchema).mutation(({ ctx, input }) => call(() => controller().pause(ctx.principal, input))),
    resume: protectedProcedure.input(automationChangeInputSchema).mutation(({ ctx, input }) => call(() => controller().resume(ctx.principal, input))),
    update: protectedProcedure.input(automationUpdateInputSchema).mutation(({ ctx, input }) => call(() => controller().update(ctx.principal, input))),
    cancel: protectedProcedure.input(automationChangeInputSchema).mutation(({ ctx, input }) => call(() => controller().cancel(ctx.principal, input))),
  });
}

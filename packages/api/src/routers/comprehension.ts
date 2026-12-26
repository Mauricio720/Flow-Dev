import type { ComprehensionController } from "../controllers/comprehensionController";
import { mapComprehensionError } from "../controllers/comprehensionErrorMapper";
import { createProductionComprehensionController } from "../infra/comprehensionComposition";
import { comprehensionCancelInputSchema, comprehensionRedoInputSchema, comprehensionSourceInputSchema } from "../schemas/comprehension";
import { protectedProcedure, router } from "../trpc";
import { lazyController } from "./lazyController";

export function createComprehensionRouter(provided?: ComprehensionController) {
  const controller = lazyController(provided, createProductionComprehensionController);
  const call = <T>(operation: () => Promise<T>) => operation().catch(mapComprehensionError);
  return router({
    view: protectedProcedure.input(comprehensionSourceInputSchema).query(({ ctx, input }) => call(() => controller().view(ctx.principal, input))),
    ensure: protectedProcedure.input(comprehensionSourceInputSchema).mutation(({ ctx, input }) => call(() => controller().ensure(ctx.principal, input))),
    generate: protectedProcedure.input(comprehensionSourceInputSchema).mutation(({ ctx, input }) => call(() => controller().generate(ctx.principal, input))),
    cancel: protectedProcedure.input(comprehensionCancelInputSchema).mutation(({ ctx, input }) => call(() => controller().cancel(ctx.principal, input))),
    redoIllustration: protectedProcedure.input(comprehensionRedoInputSchema).mutation(({ ctx, input }) => call(() => controller().redoIllustration(ctx.principal, input))),
  });
}

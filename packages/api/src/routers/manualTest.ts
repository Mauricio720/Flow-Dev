import { mapTaskError } from "../controllers/taskErrorMapper";
import type { ManualTestController } from "../controllers/manualTestController";
import { manualTestGetInputSchema, manualTestOpenInputSchema } from "../schemas/manualTest";
import { protectedProcedure, router } from "../trpc";

export function createManualTestRouter(controller?: ManualTestController) {
  let production: ManualTestController | undefined;
  const get = async () => controller ?? (production ??= (await import("../infra/manualTestComposition")).createProductionManualTestController());
  const call = <T>(operation: () => Promise<T>) => operation().catch(mapTaskError);
  return router({
    get: protectedProcedure.input(manualTestGetInputSchema).query(({ ctx, input }) => call(async () => (await get()).get(ctx.principal, input))),
    open: protectedProcedure.input(manualTestOpenInputSchema).mutation(({ ctx, input }) => call(async () => (await get()).open(ctx.principal, input))),
  });
}

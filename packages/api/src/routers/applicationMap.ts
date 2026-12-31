import { mapApplicationMapError } from "../controllers/applicationMapErrorMapper";
import type { ApplicationMapController } from "../controllers/applicationMapController";
import { createProductionApplicationMapController } from "../infra/applicationMapComposition";
import { applicationMapChatInput, applicationMapConfirmRemovalInput, applicationMapHistoryInput, applicationMapMovePositionsInput, applicationMapRequestInput, applicationMapRetryInput, applicationMapSendInput, applicationMapStartReadingInput, applicationMapViewInput } from "../schemas/applicationMap";
import { protectedProcedure, router } from "../trpc";
import { lazyController } from "./lazyController";

export function createApplicationMapRouter(provided?: ApplicationMapController) {
  const controller = lazyController(provided, createProductionApplicationMapController);
  const call = <T>(work: () => Promise<T>) => work().catch(mapApplicationMapError);
  return router({
    view: protectedProcedure.input(applicationMapViewInput).query(({ ctx, input }) => call(() => controller().view(ctx.principal, input))),
    history: protectedProcedure.input(applicationMapHistoryInput).query(({ ctx, input }) => call(() => controller().history(ctx.principal, input))),
    chat: protectedProcedure.input(applicationMapChatInput).query(({ ctx, input }) => call(() => controller().chatRead(ctx.principal, input))),
    send: protectedProcedure.input(applicationMapSendInput).mutation(({ ctx, input }) => call(() => controller().send(ctx.principal, input))),
    startReading: protectedProcedure.input(applicationMapStartReadingInput).mutation(({ ctx, input }) => call(() => controller().startReading(ctx.principal, input))),
    retry: protectedProcedure.input(applicationMapRetryInput).mutation(({ ctx, input }) => call(() => controller().retry(ctx.principal, input))),
    cancel: protectedProcedure.input(applicationMapRequestInput).mutation(({ ctx, input }) => call(() => controller().cancel(ctx.principal, input))),
    confirmRemoval: protectedProcedure.input(applicationMapConfirmRemovalInput).mutation(({ ctx, input }) => call(() => controller().confirmRemoval(ctx.principal, input))),
    discardRemoval: protectedProcedure.input(applicationMapRequestInput).mutation(({ ctx, input }) => call(() => controller().discardRemoval(ctx.principal, input))),
    movePositions: protectedProcedure.input(applicationMapMovePositionsInput).mutation(({ ctx, input }) => call(() => controller().movePositions(ctx.principal, input))),
  });
}

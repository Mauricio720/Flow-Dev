import { mapTaskError } from "../controllers/taskErrorMapper";
import type { PublicationController } from "../controllers/publicationController";
import { publicationGetInputSchema, publicationStartInputSchema } from "../schemas/publication";
import { protectedProcedure, router } from "../trpc";

export function createPublicationRouter(controller: () => PublicationController) {
  const call = <T>(operation: () => Promise<T>) => operation().catch(mapTaskError);
  return router({
    get: protectedProcedure.input(publicationGetInputSchema).query(({ ctx, input }) => call(() => controller().get(ctx.principal, input))),
    start: protectedProcedure.input(publicationStartInputSchema).mutation(({ ctx, input }) => call(() => controller().start(ctx.principal, input))),
  });
}

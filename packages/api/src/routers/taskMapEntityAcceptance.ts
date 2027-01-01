import type { MapEntityAcceptanceController } from "../controllers/mapEntityAcceptanceController";
import { taskAcceptMapEntityInputSchema } from "../schemas/tasks";
import { protectedProcedure } from "../trpc";
import { mapTaskError } from "../controllers/tasksController";

export function createTaskMapEntityAcceptanceRouter(getController: () => MapEntityAcceptanceController) {
  return { acceptMapEntity: protectedProcedure.input(taskAcceptMapEntityInputSchema).mutation(({ ctx, input }) => getController().accept(ctx.principal, input).catch(mapTaskError)) };
}

import type { WorkMachineController } from "../controllers/workMachineController";
import { mapTerminalError } from "../controllers/terminalErrorMapper";
import { machinePreviewInputSchema, machineTransferInputSchema } from "../schemas/machine";
import { protectedProcedure, router } from "../trpc";

export function createMachineRouter(controller: () => WorkMachineController) {
  const call = <T>(operation: () => Promise<T>) => operation().catch(mapTerminalError);
  return router({
    preview: protectedProcedure.input(machinePreviewInputSchema).query(({ ctx, input }) => call(() => controller().preview(ctx.principal, input))),
    transfer: protectedProcedure.input(machineTransferInputSchema).mutation(({ ctx, input }) => call(() => controller().transfer(ctx.principal, input))),
  });
}

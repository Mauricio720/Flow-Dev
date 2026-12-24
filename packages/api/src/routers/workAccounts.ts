import { WorkAccountController } from "../controllers/workAccountController";
import { mapAgentAccountError } from "../controllers/agentAccountErrorMapper";
import { workAccountGetInputSchema, workAccountSessionLimitsInputSchema, workAccountSetInputSchema } from "../schemas/workAccounts";
import { protectedProcedure, router } from "../trpc";
import { createProductionWorkAccountController } from "../infra/agentAccountComposition";
import type { UsageLimitsController } from "../controllers/usageLimitsController";
import { createProductionUsageLimitsController } from "../infra/usageLimitsComposition";
import { lazyController } from "./lazyController";

export function createWorkAccountsRouter(controller?: WorkAccountController | (() => WorkAccountController), limits?: UsageLimitsController | (() => UsageLimitsController)) {
  let production: WorkAccountController | undefined;
  const getController = () => typeof controller === "function" ? controller() : controller ?? (production ??= createProductionWorkAccountController());
  const getLimits = typeof limits === "function" ? limits : lazyController(limits, createProductionUsageLimitsController);
  return router({
    get: protectedProcedure.input(workAccountGetInputSchema).query(({ ctx, input }) => getController().get(ctx.principal, input).catch(mapAgentAccountError)),
    limits: protectedProcedure.input(workAccountGetInputSchema).query(({ ctx, input }) => getLimits().forWork(ctx.principal, input).catch(mapAgentAccountError)),
    sessionLimits: protectedProcedure.input(workAccountSessionLimitsInputSchema).query(({ ctx, input }) => getLimits().forSession(ctx.principal, input).catch(mapAgentAccountError)),
    set: protectedProcedure.input(workAccountSetInputSchema).mutation(({ ctx, input }) => getController().set(ctx.principal, input).catch(mapAgentAccountError)),
  });
}

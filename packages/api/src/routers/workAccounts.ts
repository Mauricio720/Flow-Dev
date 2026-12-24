import { WorkAccountController } from "../controllers/workAccountController";
import { mapAgentAccountError } from "../controllers/agentAccountErrorMapper";
import { accountFailoverSetInputSchema, workAccountGetInputSchema, workAccountSessionLimitsInputSchema, workAccountSetInputSchema } from "../schemas/workAccounts";
import { protectedProcedure, router } from "../trpc";
import { createProductionAccountFailoverController, createProductionWorkAccountController } from "../infra/agentAccountComposition";
import type { AccountFailoverController } from "../controllers/accountFailoverController";
import { mapAccountFailoverError } from "../controllers/accountFailoverErrorMapper";
import type { UsageLimitsController } from "../controllers/usageLimitsController";
import { createProductionUsageLimitsController } from "../infra/usageLimitsComposition";
import { lazyController } from "./lazyController";

export function createWorkAccountsRouter(controller?: WorkAccountController | (() => WorkAccountController), limits?: UsageLimitsController | (() => UsageLimitsController), failover?: AccountFailoverController | (() => AccountFailoverController)) {
  let production: WorkAccountController | undefined;
  const getController = () => typeof controller === "function" ? controller() : controller ?? (production ??= createProductionWorkAccountController());
  const getLimits = typeof limits === "function" ? limits : lazyController(limits, createProductionUsageLimitsController);
  const getFailover = typeof failover === "function" ? failover : lazyController(failover, createProductionAccountFailoverController);
  return router({
    get: protectedProcedure.input(workAccountGetInputSchema).query(({ ctx, input }) => getController().get(ctx.principal, input).catch(mapAgentAccountError)),
    limits: protectedProcedure.input(workAccountGetInputSchema).query(({ ctx, input }) => getLimits().forWork(ctx.principal, input).catch(mapAgentAccountError)),
    sessionLimits: protectedProcedure.input(workAccountSessionLimitsInputSchema).query(({ ctx, input }) => getLimits().forSession(ctx.principal, input).catch(mapAgentAccountError)),
    getFailover: protectedProcedure.input(workAccountGetInputSchema).query(({ ctx, input }) => getFailover().get(ctx.principal, input).catch(mapAccountFailoverError)),
    setFailover: protectedProcedure.input(accountFailoverSetInputSchema).mutation(({ ctx, input }) => getFailover().set(ctx.principal, input).catch(mapAccountFailoverError)),
    set: protectedProcedure.input(workAccountSetInputSchema).mutation(({ ctx, input }) => getController().set(ctx.principal, input).catch(mapAgentAccountError)),
  });
}

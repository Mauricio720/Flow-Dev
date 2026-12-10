// Type-only entry: safe to import from client code. Runtime lives in "@flow-dev/api/server".
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "./routers/index";

export type { AppRouter };
export type { IssueContextRequest } from "./application/github/scopedContextGateway";
export type { ManualTestView } from "./controllers/manualTestController";
export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;

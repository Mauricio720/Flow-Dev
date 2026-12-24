import { trpc } from "@/lib/trpc/client";
import type { RegressionRequestBody, RegressionStartBody } from "./regressionContract";
import type { TerminalScope } from "./terminalContract";

export type RegressionRoundScope = TerminalScope & { cycleId: string; round: number };

export const fetchRegression = (scope: TerminalScope) => trpc.tasks.regression.get.query(scope);
export const startRegression = (scope: TerminalScope, body: RegressionStartBody) => trpc.tasks.regression.start.mutate({ ...scope, ...body });
export const requestRegressionAction = (scope: TerminalScope, body: RegressionRequestBody) => trpc.tasks.regression.request.mutate({ ...scope, ...body });
export const fetchRegressionContent = (scope: RegressionRoundScope) => trpc.tasks.regression.content.query(scope);

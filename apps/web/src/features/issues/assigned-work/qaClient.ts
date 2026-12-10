import { trpc } from "@/lib/trpc/client";
import type { QaRequestBody, QaStartBody } from "./qaContract";
import type { TerminalScope } from "./terminalContract";

export type QaRoundScope = TerminalScope & { cycleId: string; round: number };
export type QaPlanScope = TerminalScope & { cycleId: string };

export const fetchQa = (scope: TerminalScope) => trpc.tasks.qa.get.query(scope);
export const startQa = (scope: TerminalScope, body: QaStartBody) => trpc.tasks.qa.start.mutate({ ...scope, ...body });
export const requestQaAction = (scope: TerminalScope, body: QaRequestBody) => trpc.tasks.qa.request.mutate({ ...scope, ...body });
export const fetchQaContent = (scope: QaRoundScope) => trpc.tasks.qa.content.query(scope);
export const fetchQaPlan = (scope: QaPlanScope) => trpc.tasks.qa.plan.query(scope);
export const fetchQaBugs = (scope: QaPlanScope) => trpc.tasks.qa.bugs.query(scope);

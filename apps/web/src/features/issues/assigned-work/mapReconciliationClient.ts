import type { RouterInputs, RouterOutputs } from "@flow-dev/api";
import { trpc } from "@/lib/trpc/client";
import type { TerminalScope } from "./terminalContract";

export type MapReconciliationView = RouterOutputs["mapReconciliation"]["get"];
export type MapTarget = MapReconciliationView["targets"][number];
export type MapProposal = NonNullable<MapTarget["proposal"]>;
export type MapDecision = RouterInputs["mapReconciliation"]["decide"]["decision"];
export type DecisionInput = { linkId: string; version: number; decision: MapDecision; reason?: string; listHash?: string };

export const fetchMapReconciliation = (scope: TerminalScope) => trpc.mapReconciliation.get.query(scope);
export const decideMapProposal = (scope: TerminalScope, input: DecisionInput) => trpc.mapReconciliation.decide.mutate({ ...scope, ...input });
export const adjustMapProposal = (scope: TerminalScope, input: { linkId: string; version: number; request: string }) => trpc.mapReconciliation.adjust.mutate({ ...scope, ...input, requestKey: crypto.randomUUID() });
export const retryMapProposal = (scope: TerminalScope) => trpc.mapReconciliation.retry.mutate({ ...scope, requestKey: crypto.randomUUID() });
export const concludeMapReconciliation = (scope: TerminalScope, version: number) => trpc.mapReconciliation.conclude.mutate({ ...scope, version });

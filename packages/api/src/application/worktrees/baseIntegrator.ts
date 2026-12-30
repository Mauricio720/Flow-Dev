import type { RemoteFailure } from "./remoteBranch";

export type BaseTarget = { checkoutRoot: string; path: string; branch: string; repository: string; baseBranch: string };
export type BaseCheck = { kind: "current" | "mergeable"; baseSha: string } | { kind: "conflict"; baseSha: string; files: string[] } | { kind: "unavailable"; reason: RemoteFailure };
export type AppliedIntegration = { baseSha: string; backupRef: string; mergedTree: string };
export type BaseBegin = Exclude<BaseCheck, { kind: "conflict" }> | (AppliedIntegration & { kind: "integrated" }) | (AppliedIntegration & { kind: "conflict"; files: string[] }) | { kind: "refused"; reason: string };
export type IntegrationRef = { id: string; checkoutRoot: string; path: string; branch: string; baseSha: string; files: string[] };
export type BaseComplete = { kind: "resolved"; extraFiles: string[] } | { kind: "invalid"; reason: string };

export interface BaseIntegrator {
  check(input: BaseTarget): Promise<BaseCheck>;
  begin(input: BaseTarget & { id: string }): Promise<BaseBegin>;
  complete(input: IntegrationRef): Promise<BaseComplete>;
  restore(input: IntegrationRef): Promise<boolean>;
  discard(input: { checkoutRoot: string; ids: string[] }): Promise<void>;
}

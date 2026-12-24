export type AccountFailoverErrorReason = "not_found" | "not_operator" | "stale";

export class AccountFailoverError extends Error {
  constructor(readonly reason: AccountFailoverErrorReason, message: string) { super(message); this.name = "AccountFailoverError"; }
}

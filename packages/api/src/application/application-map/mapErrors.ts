export const MAP_REQUEST_FAILURES = ["agent_missing", "agent_signed_out", "usage_limit", "model_unavailable", "timeout", "invalid_output", "provider_failed", "interrupted", "access_lost", "repository_archived", "map_not_empty"] as const;
export type MapRequestFailure = (typeof MAP_REQUEST_FAILURES)[number];

export function mapRequestFailure(error: unknown): MapRequestFailure {
  const reason = error instanceof Error ? error.message : "";
  return MAP_REQUEST_FAILURES.find((value) => value === reason) ?? "provider_failed";
}

export class MapError extends Error {
  constructor(readonly reason: "invalid_message" | "request_active" | "map_not_empty" | "request_not_found" | "request_not_retryable" | "request_cancelled" | "removal_not_pending" | "removal_resolved" | "invalid_position", message: string) {
    super(message);
    this.name = "MapError";
  }
}

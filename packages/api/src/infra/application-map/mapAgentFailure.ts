import { AgentRunError } from "../../application/agents/localAgentRunner";

export function mapAgentFailure(error: unknown) {
  if (error instanceof AgentRunError) {
    if (error.failure === "missing_binary") return failure("agent_missing");
    if (error.failure === "not_signed_in") return failure("agent_signed_out");
    if (error.failure === "model_unavailable") return failure("model_unavailable");
    if (error.failure === "invalid_output") return failure("invalid_output");
    if (error.failure === "timeout") return failure("timeout");
    if (error.failure === "usage_limit") return failure("usage_limit");
    if (error.failure === "cancelled") return failure("interrupted");
    if (error.failure === "isolation_unavailable") return failure("provider_failed");
    return failure("provider_failed");
  }
  if (error instanceof Error && ["agent_missing", "agent_signed_out", "usage_limit", "model_unavailable", "invalid_output", "timeout", "interrupted"].includes(error.message)) return failure(error.message as ReturnType<typeof failure>["reason"]);
  return failure("provider_failed");
}

function failure(reason: "agent_missing" | "agent_signed_out" | "usage_limit" | "model_unavailable" | "invalid_output" | "timeout" | "provider_failed" | "interrupted") {
  return Object.assign(new Error(reason), { reason });
}

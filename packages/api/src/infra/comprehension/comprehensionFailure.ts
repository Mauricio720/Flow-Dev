import { AgentRunError } from "../../application/agents/localAgentRunner";
import { ComprehensionRunError } from "../../application/comprehension/comprehensionGateways";

export function comprehensionFailure(error: unknown): ComprehensionRunError {
  if (error instanceof ComprehensionRunError) return error;
  if (!(error instanceof AgentRunError)) return new ComprehensionRunError("provider_failed", error);
  if (error.failure === "cancelled") return new ComprehensionRunError("cancelled", error);
  if (error.failure === "missing_binary" || error.failure === "not_signed_in" || error.failure === "isolation_unavailable" || error.failure === "model_unavailable") return new ComprehensionRunError("agent_unavailable", error);
  return new ComprehensionRunError(error.failure, error);
}

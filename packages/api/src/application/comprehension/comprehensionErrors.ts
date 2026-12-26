export type ComprehensionErrorReason = "source_unknown" | "source_forbidden" | "source_missing" | "document_unavailable" | "source_too_large" | "source_empty" | "agent_settings_invalid" | "request_not_queued" | "experience_forbidden";
export type ComprehensionFailure = "agent_unavailable" | "usage_limit" | "timeout" | "invalid_output" | "low_fidelity" | "provider_failed" | "interrupted" | "image_missing" | "composition_invalid";

export class ComprehensionError extends Error {
  constructor(public readonly reason: ComprehensionErrorReason) {
    super(reason);
    this.name = "ComprehensionError";
  }
}

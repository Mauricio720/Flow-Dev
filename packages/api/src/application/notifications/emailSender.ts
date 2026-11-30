export type OutgoingEmail = { to: string; subject: string; html: string; text: string; idempotencyKey: string };
export type EmailSendFailure = { code: "rate_limited" | "unavailable" | "network" | "rejected" | "unauthorized"; transient: boolean };

export class EmailSendError extends Error {
  constructor(readonly failure: EmailSendFailure) {
    super(failure.code);
    this.name = "EmailSendError";
  }
}

export interface EmailSender {
  send(email: OutgoingEmail): Promise<{ providerId: string }>;
}

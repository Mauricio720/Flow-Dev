import type { EmailSendFailure } from "../../application/notifications/emailSender";

export function translateResendStatus(status: number): EmailSendFailure {
  if (status === 429) return { code: "rate_limited", transient: true };
  if (status >= 500) return { code: "unavailable", transient: true };
  if (status === 401 || status === 403) return { code: "unauthorized", transient: false };
  return { code: "rejected", transient: false };
}

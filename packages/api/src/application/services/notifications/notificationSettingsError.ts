export class NotificationSettingsError extends Error {
  constructor(readonly reason: "not_configured" | "invalid_email" | "too_many_requests" | "no_pending" | "invalid_link" | "telegram_not_configured") { super(reason); }
}

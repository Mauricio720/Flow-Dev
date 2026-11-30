import { EmailSendError, type EmailSender, type OutgoingEmail } from "../../application/notifications/emailSender";
import { translateResendStatus } from "./resendErrorTranslation";

type ResendConfig = { apiKey: string; from: string; apiUrl?: string; fetcher?: typeof fetch };

export class ResendEmailSender implements EmailSender {
  private readonly apiUrl: string;
  private readonly fetcher: typeof fetch;
  constructor(private readonly config: ResendConfig) {
    this.apiUrl = (config.apiUrl ?? "https://api.resend.com").replace(/\/$/, "");
    this.fetcher = config.fetcher ?? fetch;
  }
  async send(email: OutgoingEmail): Promise<{ providerId: string }> {
    let response: Response;
    try {
      response = await this.fetcher(`${this.apiUrl}/emails`, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.config.apiKey}`, "Content-Type": "application/json", "Idempotency-Key": email.idempotencyKey },
        body: JSON.stringify({ from: this.config.from, to: [email.to], subject: email.subject, html: email.html, text: email.text }),
      });
    } catch {
      throw new EmailSendError({ code: "network", transient: true });
    }
    if (!response.ok) throw new EmailSendError(translateResendStatus(response.status));
    const payload: unknown = await response.json();
    if (!isProviderResponse(payload)) throw new EmailSendError({ code: "rejected", transient: false });
    return { providerId: payload.id };
  }
}

function isProviderResponse(payload: unknown): payload is { id: string } {
  return typeof payload === "object" && payload !== null && "id" in payload && typeof payload.id === "string" && payload.id.length > 0;
}

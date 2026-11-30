import type { EmailSender, OutgoingEmail } from "../../src/application/notifications/emailSender";

export class InMemoryEmailSender implements EmailSender {
  readonly sent: OutgoingEmail[] = [];
  private readonly outcomes: Array<{ providerId: string } | Error> = [];
  queue(...outcomes: Array<{ providerId: string } | Error>) { this.outcomes.push(...outcomes); }
  async send(email: OutgoingEmail) {
    this.sent.push(email);
    const outcome = this.outcomes.shift() ?? { providerId: `email-${this.sent.length}` };
    if (outcome instanceof Error) throw outcome;
    return outcome;
  }
}

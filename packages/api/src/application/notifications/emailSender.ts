import type { ChannelMessage, ChannelSendFailure, ChannelSender } from "./channelSender";

export type OutgoingEmail = ChannelMessage;
export type EmailSendFailure = ChannelSendFailure;

export class EmailSendError extends Error {
  constructor(readonly failure: EmailSendFailure) {
    super(failure.code);
    this.name = "EmailSendError";
  }
}

export interface EmailSender extends ChannelSender {
  send(email: OutgoingEmail): Promise<{ providerId: string; formatFallback?: boolean }>;
}

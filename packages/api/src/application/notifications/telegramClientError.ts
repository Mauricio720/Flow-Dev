import type { ChannelSendFailure } from "./channelSender";

export type TelegramFailure = ChannelSendFailure | { code: "conflict" } | { code: "bad_format"; transient: false };
export type TelegramClientErrorCode = TelegramFailure["code"];

export class TelegramClientError extends Error {
  readonly code: TelegramClientErrorCode;
  constructor(readonly failure: TelegramFailure) {
    super(failure.code);
    this.name = "TelegramClientError";
    this.code = failure.code;
  }
}

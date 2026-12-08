import type { ChannelSendFailure } from "./channelSender";

export type TelegramFailure = ChannelSendFailure | { code: "conflict" };
export type TelegramClientErrorCode = ChannelSendFailure["code"] | "conflict";

export class TelegramClientError extends Error {
  readonly code: TelegramClientErrorCode;
  constructor(readonly failure: TelegramFailure) {
    super(failure.code);
    this.name = "TelegramClientError";
    this.code = failure.code;
  }
}

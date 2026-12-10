import type { ChannelSendFailure } from "./channelSender";

export class UnbuildableMessageError extends Error {
  readonly failure: ChannelSendFailure = { code: "rejected", transient: false };

  constructor() {
    super("unbuildable_message");
    this.name = "UnbuildableMessageError";
  }
}

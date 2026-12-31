import type { SessionPrincipal } from "../../../../context";
import type { MapChatDao, MapChatRequest, MapChatSubmission } from "../../../../application/database/dao/mapChatDao";
import type { Database } from "../../client";
import { submitMapChat } from "./mapChatSubmission";
import { cancelMapChat, discardMapRemoval, retryMapChat } from "./mapChatRequestActions";

export class DrizzleMapChatDao implements MapChatDao {
  constructor(private readonly database: Database, private readonly now: () => Date = () => new Date()) {}

  submit(input: MapChatSubmission) {
    return submitMapChat(this.database, input, this.now());
  }

  retry(actor: SessionPrincipal, input: { projectId: string; requestId: string; requestKey: string; hostId: string }) {
    return retryMapChat(this.database, { ...input, userId: actor.userId, now: this.now() });
  }

  cancel(actor: SessionPrincipal, input: { projectId: string; requestId: string }): Promise<MapChatRequest> {
    return cancelMapChat(this.database, { ...input, userId: actor.userId, now: this.now() });
  }

  discardRemoval(actor: SessionPrincipal, input: { projectId: string; requestId: string }) {
    return discardMapRemoval(this.database, { ...input, userId: actor.userId, now: this.now() });
  }
}

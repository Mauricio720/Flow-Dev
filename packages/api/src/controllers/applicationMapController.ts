import type { MapChatService } from "../application/services/application-map/mapChatService";
import type { MapChangeService } from "../application/services/application-map/mapChangeService";
import type { MapQueryService } from "../application/services/application-map/mapQueryService";
import type { SessionPrincipal } from "../context";

export class ApplicationMapController {
  constructor(private readonly queries: MapQueryService, private readonly chat: MapChatService, private readonly changes: MapChangeService) {}

  view(actor: SessionPrincipal, input: Parameters<MapQueryService["view"]>[1]) { return this.queries.view(actor, input); }
  history(actor: SessionPrincipal, input: Parameters<MapQueryService["history"]>[1]) { return this.queries.history(actor, input); }
  chatRead(actor: SessionPrincipal, input: Parameters<MapQueryService["chat"]>[1]) { return this.queries.chat(actor, input); }
  send(actor: SessionPrincipal, input: Parameters<MapChatService["send"]>[1]) { return this.chat.send(actor, input); }
  startReading(actor: SessionPrincipal, input: Parameters<MapChatService["startReading"]>[1]) { return this.chat.startReading(actor, input); }
  retry(actor: SessionPrincipal, input: Parameters<MapChatService["retry"]>[1]) { return this.chat.retry(actor, input); }
  cancel(actor: SessionPrincipal, input: Parameters<MapChatService["cancel"]>[1]) { return this.chat.cancel(actor, input); }
  confirmRemoval(actor: SessionPrincipal, input: Parameters<MapChangeService["confirmRemoval"]>[1]) { return this.changes.confirmRemoval(actor, input); }
  discardRemoval(actor: SessionPrincipal, input: Parameters<MapChatService["discardRemoval"]>[1]) { return this.chat.discardRemoval(actor, input); }
  movePositions(actor: SessionPrincipal, input: Parameters<MapChangeService["movePositions"]>[1]) { return this.changes.movePositions(actor, input); }
}

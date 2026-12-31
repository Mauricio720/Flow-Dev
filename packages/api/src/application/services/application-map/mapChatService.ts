import type { SessionPrincipal } from "../../../context";
import type { MapChatDao, MapChatContext } from "../../database/dao/mapChatDao";
import { PROJECT_READING_KIND, PROJECT_READING_MESSAGE } from "../../application-map/projectReadingRules";
import { MapError } from "../../application-map/mapErrors";

type RepositoryAccess = { requireRead(actor: SessionPrincipal, projectId: string): Promise<unknown>; requireWrite(actor: SessionPrincipal, projectId: string): Promise<unknown> };

export class MapChatService {
  constructor(private readonly dao: MapChatDao, private readonly repositories: RepositoryAccess, private readonly hostId: () => string) {}

  async send(actor: SessionPrincipal, input: { projectId: string; requestKey: string; message: string; levelId: string | null; selected: MapChatContext["selected"] }) {
    await this.repositories.requireWrite(actor, input.projectId);
    const message = input.message.trim();
    if (!message || message.length > 4000) throw new MapError("invalid_message", "A mensagem deve ter de 1 a 4.000 caracteres.");
    return this.dao.submit({ projectId: input.projectId, userId: actor.userId, requestKey: input.requestKey, hostId: this.hostId(), message, context: { levelId: input.levelId, selected: input.selected } });
  }

  async startReading(actor: SessionPrincipal, input: { projectId: string; requestKey: string }) {
    await this.repositories.requireWrite(actor, input.projectId);
    const context = { levelId: null, selected: null, kind: PROJECT_READING_KIND } as const;
    return this.dao.submit({ projectId: input.projectId, userId: actor.userId, requestKey: input.requestKey, hostId: this.hostId(), message: PROJECT_READING_MESSAGE, context });
  }

  async retry(actor: SessionPrincipal, input: { projectId: string; requestId: string; requestKey: string }) {
    await this.repositories.requireWrite(actor, input.projectId);
    return this.dao.retry(actor, { ...input, hostId: this.hostId() });
  }

  async cancel(actor: SessionPrincipal, input: { projectId: string; requestId: string }) {
    await this.repositories.requireRead(actor, input.projectId);
    return this.dao.cancel(actor, input);
  }

  async discardRemoval(actor: SessionPrincipal, input: { projectId: string; requestId: string }) {
    await this.repositories.requireRead(actor, input.projectId);
    await this.dao.discardRemoval(actor, input);
  }
}

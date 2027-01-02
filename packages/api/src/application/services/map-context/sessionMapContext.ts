import type { MapContextService } from "./mapContextService";
import type { MapContextLog } from "./mapContextLog";
import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { SessionPurposeKind } from "../../terminal/sessionPurposeKind";
import type { AttachmentFileStore } from "../../terminal/attachmentFileStore";
import { receivesMapContext } from "./mapContextPurposes";
import type { MapContextInput } from "./mapContextTypes";

export class SessionMapContext {
  private readonly pending = new Map<string, { version: NonNullable<Awaited<ReturnType<MapContextService["forTask"]>>>; missingGuides: string[] }>();
  constructor(private readonly service: MapContextService, private readonly files: Pick<AttachmentFileStore, "writeSessionFile">, private readonly log: MapContextLog, private readonly findMissing: (checkoutPath: string, input: MapContextInput) => Promise<string[]> = async () => []) {}

  async deliver(session: TerminalSessionRecord, attachmentsDir: string): Promise<string | null> {
    if (!receivesMapContext(session.purpose as SessionPurposeKind)) return null;
    const version = await this.service.forTask({ taskId: session.taskId, projectId: session.projectId });
    if (!version) return null;
    const missingGuides = await this.findMissing(session.checkoutPath, version.input);
    const content = this.service.file(version, { missing: missingGuides });
    const path = await this.files.writeSessionFile(attachmentsDir, "mapa-contexto.md", new TextEncoder().encode(content));
    this.pending.set(session.id, { version, missingGuides });
    return path;
  }

  async record(session: TerminalSessionRecord) {
    const pending = this.pending.get(session.id);
    if (!pending) return;
    const { version, missingGuides } = pending;
    await this.service.recordDelivery({ contextId: version.contextId, sessionId: session.id, missingGuides });
    this.log.delivered({ taskId: session.taskId, purpose: session.purpose as SessionPurposeKind, version: version.number, bytes: version.bytes, targets: version.targets, missingGuides: missingGuides.length });
    this.pending.delete(session.id);
  }
}

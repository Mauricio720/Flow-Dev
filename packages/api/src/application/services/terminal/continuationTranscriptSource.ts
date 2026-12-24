import type { ContinuationTranscriptDao } from "../../database/dao/continuationTranscriptDao";
import type { SessionChainDao } from "../../database/dao/sessionChainDao";
import type { SessionContextBuilder } from "../../terminal/sessionContext";
import type { ContinuationEntry } from "./continuationPrompt";
import { entriesOf, splitUnanswered } from "./continuationEntries";

export type LoadedContinuation = { originalPrompt: string | null; transcript: ContinuationEntry[]; pendingMessage?: string; attachmentNames: string[] };

export type ContinuationSourceDeps = { transcripts: ContinuationTranscriptDao; chain: Pick<SessionChainDao, "idsFromRoot">; context: Pick<SessionContextBuilder, "readPrompt"> };

export class ContinuationTranscriptSource {
  constructor(private readonly deps: ContinuationSourceDeps) {}

  ownPrompt(sessionId: string) {
    return this.deps.context.readPrompt(sessionId);
  }

  async load(sessionId: string): Promise<LoadedContinuation> {
    const chainIds = await this.deps.chain.idsFromRoot(sessionId);
    const ids = chainIds.length > 0 ? chainIds : [sessionId];
    const [originalPrompt, ...rows] = await Promise.all([this.deps.context.readPrompt(ids[0]!), ...ids.map((id) => this.deps.transcripts.rowsOf(id))]);
    const { transcript, pendingMessage } = splitUnanswered(rows.flatMap(entriesOf));
    const attachmentNames = [...new Set(rows.flatMap((sessionRows) => sessionRows.attachmentNames))];
    return { originalPrompt, transcript, pendingMessage, attachmentNames };
  }
}

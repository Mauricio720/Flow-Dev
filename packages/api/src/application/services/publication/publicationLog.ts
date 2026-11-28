import type { PublicationCategory } from "./publicationReport";

export type PublicationStartedEvent = { publicationId: string; taskId: string; sessionId: string | null; agent: string; branchCreated: boolean };
export type PublicationFinishedEvent = { publicationId: string; taskId: string; sessionId: string | null; state: "opened" | "blocked"; durationMs: number; reason: PublicationCategory | null };

export interface PublicationLog {
  started(event: PublicationStartedEvent): void;
  finished(event: PublicationFinishedEvent): void;
}

export class ConsolePublicationLog implements PublicationLog {
  started(event: PublicationStartedEvent) {
    console.info("[publication_started]", JSON.stringify(event));
  }

  finished(event: PublicationFinishedEvent) {
    console.info("[publication_finished]", JSON.stringify(event));
  }
}

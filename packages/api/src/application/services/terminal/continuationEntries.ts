import type { ContinuationRows } from "../../database/dao/continuationTranscriptDao";
import type { QuestionPayload } from "../../terminal/sessionInteraction";
import type { SessionRequestRecord } from "../../terminal/sessionInteractionPorts";
import type { ContinuationEntry } from "./continuationPrompt";
import { UNANSWERED_QUESTION_TEXT } from "./continuationPromptCopy";

const PENDING_MESSAGE_SEPARATOR = "\n\n";

type Timed = { at: Date; order: number; entries: ContinuationEntry[] };
type StoredAnswer = { answers?: Record<string, string | string[]> };

export function entriesOf(rows: ContinuationRows): ContinuationEntry[] {
  const messages = rows.messages.map((message, order): Timed => ({ at: message.occurredAt, order, entries: [{ speaker: message.role === "user" ? "person" : "agent", text: message.content }] }));
  const questions = rows.questions.map((request, order): Timed => ({ at: request.createdAt, order, entries: questionEntries(request) }));
  const ordered = [...messages, ...questions].sort((left, right) => left.at.getTime() - right.at.getTime() || left.order - right.order);
  return ordered.flatMap((item) => item.entries);
}

export function splitUnanswered(entries: ContinuationEntry[]) {
  let answeredUntil = entries.length;
  while (answeredUntil > 0 && entries[answeredUntil - 1]!.speaker === "person") answeredUntil -= 1;
  const unanswered = entries.slice(answeredUntil);
  const pendingMessage = unanswered.length > 0 ? unanswered.map((entry) => entry.text).join(PENDING_MESSAGE_SEPARATOR) : undefined;
  return { transcript: entries.slice(0, answeredUntil), pendingMessage };
}

function questionEntries(request: SessionRequestRecord): ContinuationEntry[] {
  const questions = (request.payload as QuestionPayload).questions;
  const answers = ((request.answer ?? {}) as StoredAnswer).answers ?? {};
  return questions.flatMap((question) => [{ speaker: "question" as const, text: question.question }, { speaker: "answer" as const, text: answerText(answers[question.id ?? question.question]) }]);
}

function answerText(answer: string | string[] | undefined) {
  if (answer === undefined) return UNANSWERED_QUESTION_TEXT;
  return Array.isArray(answer) ? answer.join(", ") : answer;
}

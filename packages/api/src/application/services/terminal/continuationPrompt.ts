import { AGENT_LABEL, ANSWER_LABEL, CONTINUATION_ATTACHMENTS_HEADING, CONTINUATION_CONVERSATION_HEADING, CONTINUATION_INSTRUCTION, CONTINUATION_INTRO, CONTINUATION_MAX_CHARS, CONTINUATION_OMITTED_NOTICE, CONTINUATION_PENDING_HEADING, PERSON_LABEL, QUESTION_LABEL } from "./continuationPromptCopy";

export type ContinuationSpeaker = "person" | "agent" | "question" | "answer";
export type ContinuationEntry = { speaker: ContinuationSpeaker; text: string };
export type ContinuationInput = { originalPrompt: string | null; transcript: ContinuationEntry[]; pendingMessage?: string; attachmentNames?: string[] };

export { CONTINUATION_MAX_CHARS, CONTINUATION_OMITTED_NOTICE };

const BLOCK_SEPARATOR = "\n\n";
const SPEAKER_LABELS: Record<ContinuationSpeaker, string> = { person: PERSON_LABEL, agent: AGENT_LABEL, question: QUESTION_LABEL, answer: ANSWER_LABEL };

export function formatTranscript(transcript: ContinuationEntry[]) {
  return transcript.map((entry) => `${SPEAKER_LABELS[entry.speaker]}: ${entry.text}`).join(BLOCK_SEPARATOR);
}

function fitConversation(conversation: string) {
  if (conversation.length <= CONTINUATION_MAX_CHARS) return conversation;
  return `${CONTINUATION_OMITTED_NOTICE}\n${conversation.slice(-CONTINUATION_MAX_CHARS)}`;
}

function conversationBlock(transcript: ContinuationEntry[]) {
  if (transcript.length === 0) return null;
  return `${CONTINUATION_CONVERSATION_HEADING}\n${fitConversation(formatTranscript(transcript))}`;
}

function attachmentsBlock(names: string[] = []) {
  if (names.length === 0) return null;
  return `${CONTINUATION_ATTACHMENTS_HEADING}\n${names.map((name) => `- ${name}`).join("\n")}`;
}

function pendingBlock(message: string | undefined) {
  return message === undefined ? null : `${CONTINUATION_PENDING_HEADING}\n${message}`;
}

export function buildContinuationPrompt(input: ContinuationInput): string {
  const history = [conversationBlock(input.transcript), attachmentsBlock(input.attachmentNames), pendingBlock(input.pendingMessage)];
  const hasHistory = history.some((block) => block !== null);
  const blocks = [input.originalPrompt, hasHistory ? CONTINUATION_INTRO : null, ...history, CONTINUATION_INSTRUCTION];
  return blocks.filter((block): block is string => block !== null).join(BLOCK_SEPARATOR);
}

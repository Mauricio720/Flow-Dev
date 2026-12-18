import { EMPTY_QUESTION, isAnswered, questionKey, type AnswerState, type QuestionState } from "./questionAnswerModel";
import type { QuestionItem } from "./sessionContract";

const NOT_FOUND = -1;

export function isQuestionAnswered(question: QuestionItem, answers: AnswerState) {
  return isAnswered(answers[questionKey(question)] ?? EMPTY_QUESTION);
}

export function firstUnansweredIndex(questions: QuestionItem[], answers: AnswerState) {
  const index = questions.findIndex((question) => !isQuestionAnswered(question, answers));
  return index === NOT_FOUND ? 0 : index;
}

export function nextUnansweredIndex(questions: QuestionItem[], answers: AnswerState, from: number) {
  const ordered = [...questions.keys()].map((step) => (from + 1 + step) % questions.length);
  const next = ordered.find((index) => index !== from && !isQuestionAnswered(questions[index]!, answers));
  return next ?? null;
}

export function wrapTabIndex(index: number, count: number) {
  return (index + count) % count;
}

export function advancesOnPick(question: QuestionItem, state: QuestionState) {
  return !question.multiSelect && !state.other && state.labels.length > 0;
}

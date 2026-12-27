"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { isComplete, questionKey, toAnswers, type AnswerState, type QuestionState } from "../questionAnswerModel";
import { advancesOnPick, isQuestionAnswered, nextUnansweredIndex } from "../questionTabsModel";
import type { ActionResult, QuestionAnswers, QuestionEntry } from "../sessionContract";
import { questionLabelFor, SUBMIT_ANSWERS_LABEL } from "../sessionCopy";
import { QuestionField } from "./QuestionField";
import { QuestionSummary } from "./QuestionSummary";
import { QuestionTabbedView } from "./QuestionTabs";

type Props = { entry: QuestionEntry; agent?: string; canAnswer: boolean; busy: boolean; onAnswer: (requestId: string, answers: QuestionAnswers) => Promise<ActionResult> };

const FRAME = "space-y-3 rounded-xl border-2 border-clarify/40 bg-raised p-4";
const PENDING_FRAME = "flex min-h-0 flex-1 flex-col gap-3 rounded-xl border-2 border-clarify/60 bg-raised p-3 shadow-raised sm:p-4";
const FIRST_QUESTION = 0;

function useQuestionForm(entry: QuestionEntry) {
  const [answers, setAnswers] = useState<AnswerState>({});
  const [selected, setSelected] = useState(FIRST_QUESTION);
  const change = (index: number, next: QuestionState) => {
    const question = entry.questions[index]!;
    const updated = { ...answers, [questionKey(question)]: next };
    setAnswers(updated);
    if (advancesOnPick(question, next)) setSelected(nextUnansweredIndex(entry.questions, updated, index) ?? index);
  };
  const reset = () => {
    setAnswers({});
    setSelected(FIRST_QUESTION);
  };
  return { answers, selected, setSelected, change, reset };
}

function QuestionResponseForm({ entry, busy, onAnswer }: Pick<Props, "entry" | "busy" | "onAnswer">) {
  const id = useId();
  const form = useQuestionForm(entry);
  const [failure, setFailure] = useState<string | null>(null);
  async function submit() {
    setFailure(null);
    const result = await onAnswer(entry.id, toAnswers(entry.questions, form.answers));
    setFailure(result);
    if (!result) form.reset();
  }
  const question = entry.questions[form.selected];
  return (
    <>
      {question && <QuestionTabbedView idPrefix={id} questions={entry.questions} selected={form.selected} onSelect={form.setSelected} answeredAt={(index) => isQuestionAnswered(entry.questions[index]!, form.answers)}>
        <QuestionField key={`${questionKey(question)}-${form.selected}`} id={`${id}-${form.selected}`} question={question} value={form.answers[questionKey(question)]} disabled={busy} onChange={(next) => form.change(form.selected, next)} />
      </QuestionTabbedView>}
      {failure && <p role="alert" className="shrink-0 text-sm text-destructive">{failure}</p>}
      <Button type="button" className="shrink-0 self-start max-sm:w-full" disabled={busy || !isComplete(entry.questions, form.answers)} onClick={() => void submit()}>{SUBMIT_ANSWERS_LABEL}</Button>
    </>
  );
}

export function QuestionRequestCard({ entry, agent = "claude", canAnswer, busy, onAnswer }: Props) {
  const label = questionLabelFor(agent);
  if (entry.status !== "pending" || !canAnswer) return <section aria-label={label} className={FRAME}><QuestionSummary entry={entry} /></section>;
  return <section aria-label={label} className={PENDING_FRAME}><QuestionResponseForm entry={entry} busy={busy} onAnswer={onAnswer} /></section>;
}

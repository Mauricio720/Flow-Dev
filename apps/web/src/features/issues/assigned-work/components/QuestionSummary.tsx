"use client";

import { useId, useState } from "react";
import type { QuestionEntry } from "../sessionContract";
import { questionKey } from "../questionAnswerModel";
import { ANSWERED_LABEL, CANCELLED_LABEL, SECRET_ANSWER_HIDDEN, WAITING_FOR_OPERATOR_LABEL } from "../sessionCopy";
import { QuestionTabbedView } from "./QuestionTabs";

const ANSWERED_STATUS = "answered";
const CANCELLED_STATUS = "cancelled";
const FIRST_QUESTION = 0;

function answerText(entry: QuestionEntry, question: QuestionEntry["questions"][number]) {
  if (question.secret) return SECRET_ANSWER_HIDDEN;
  const answer = entry.answers?.[questionKey(question)] ?? entry.answers?.[question.question];
  return Array.isArray(answer) ? answer.join(", ") : answer;
}

function statusNote(entry: QuestionEntry) {
  if (entry.status === CANCELLED_STATUS) return CANCELLED_LABEL;
  return entry.status === ANSWERED_STATUS ? ANSWERED_LABEL : WAITING_FOR_OPERATOR_LABEL;
}

export function QuestionSummary({ entry }: { entry: QuestionEntry }) {
  const id = useId();
  const [selected, setSelected] = useState(FIRST_QUESTION);
  const question = entry.questions[selected];
  return (
    <div className="space-y-3">
      {question && <QuestionTabbedView idPrefix={id} questions={entry.questions} selected={selected} onSelect={setSelected}>
        <div className="space-y-1 text-sm">
          <p className="font-medium text-ink">{question.question}</p>
          {entry.status === ANSWERED_STATUS && <p className="text-ink-2 [overflow-wrap:anywhere]">{answerText(entry, question)}</p>}
        </div>
      </QuestionTabbedView>}
      <p className="text-xs text-ink-3">{statusNote(entry)}</p>
    </div>
  );
}

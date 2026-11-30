"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { FIX_TYPES, type FixChoices, type FixType } from "../reviewContract";
import { CHOOSE_BY_TYPE_LABEL, FIXES_FIELD_LABEL, FIX_DEFAULT_LABEL, FOLLOW_DEFAULT_LABEL } from "../reviewCopy";
import type { AgentChoice, AgentOption } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";

export type FixFailure = { type: string | null; message: string };
type Props = { agents: AgentOption[]; value: FixChoices; onChange: (value: FixChoices) => void; failure: FixFailure | null };
type RowProps = { type: FixType; agents: AgentOption[]; value: FixChoices; onChange: (value: FixChoices) => void; failure: FixFailure | null };

function withTypeChoice(fixes: FixChoices, type: FixType, choice: AgentChoice | null): FixChoices {
  const choiceOf = (candidate: FixType) => candidate === type ? choice : fixes.byType.find((entry) => entry.type === candidate)?.choice ?? null;
  const byType = FIX_TYPES.flatMap((candidate) => {
    const own = choiceOf(candidate);
    return own ? [{ type: candidate, choice: own }] : [];
  });
  return { ...fixes, byType };
}

function FailureNote({ failure, owner }: { failure: FixFailure | null; owner: string }) {
  if (failure?.type !== owner) return null;
  return <p role="alert" className="text-sm text-destructive">{failure.message}</p>;
}

function FixTypeRow({ type, agents, value, onChange, failure }: RowProps) {
  const own = value.byType.find((entry) => entry.type === type)?.choice ?? null;
  const follow = (checked: boolean) => onChange(withTypeChoice(value, type, checked ? null : value.default));
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-ink">{type}</legend>
      <label className="flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" checked={own === null} onChange={(event) => follow(event.target.checked)} className="size-4 accent-primary" />{FOLLOW_DEFAULT_LABEL}</label>
      {own ? <AgentChoiceField compact agents={agents} value={own} onChange={(choice) => onChange(withTypeChoice(value, type, choice))} /> : null}
      <FailureNote failure={failure} owner={type} />
    </fieldset>
  );
}

function useDisclosure(failure: FixFailure | null) {
  const [expanded, setExpanded] = useState(false);
  const [shownFailure, setShownFailure] = useState(failure);
  if (failure !== shownFailure) {
    setShownFailure(failure);
    if (failure && FIX_TYPES.some((type) => type === failure.type)) setExpanded(true);
  }
  return { expanded, toggle: () => setExpanded((value) => !value) };
}

export function FixChoicesField({ agents, value, onChange, failure }: Props) {
  const panelId = useId();
  const disclosure = useDisclosure(failure);
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium text-ink">{FIXES_FIELD_LABEL}</legend>
      <fieldset className="space-y-2">
        <legend className="text-xs text-ink-3">{FIX_DEFAULT_LABEL}</legend>
        <AgentChoiceField compact agents={agents} value={value.default} onChange={(choice) => onChange({ ...value, default: choice })} />
        <FailureNote failure={failure} owner={FIX_DEFAULT_LABEL} />
      </fieldset>
      <Button type="button" variant="ghost" aria-expanded={disclosure.expanded} aria-controls={panelId} onClick={disclosure.toggle}>{CHOOSE_BY_TYPE_LABEL}</Button>
      <div id={panelId} hidden={!disclosure.expanded} className="space-y-4">
        {FIX_TYPES.map((type) => <FixTypeRow key={type} type={type} agents={agents} value={value} onChange={onChange} failure={failure} />)}
      </div>
    </fieldset>
  );
}

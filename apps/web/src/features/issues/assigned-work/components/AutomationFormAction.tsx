"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import type { AutomationContextValue } from "../automationContext";
import { UNSAVED_PLAN_REASON } from "../automationFormCopy";
import { AutomationForm, type AutomationFormProps } from "./AutomationForm";
import { StartFormDialog } from "./StartFormDialog";

type FormSettings = Pick<AutomationFormProps, "defaults" | "lockedStages" | "submitLabel" | "onSubmit">;
type Props = FormSettings & { label: string; title: string; automation: AutomationContextValue; className?: string };

export function AutomationFormAction({ label, title, automation, className, ...settings }: Props) {
  const [opened, setOpened] = useState<{ host: HTMLDialogElement | null } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { view, plan, agents, reviewer, busy, showStage } = automation;
  const route = view?.route ?? "plan";
  const dialog = opened ? (
    <StartFormDialog title={title} trigger={trigger} busy={busy} onClose={() => setOpened(null)}>
      {(close) => {
        const showPlan = () => { close(); showStage("execution"); };
        const planModels = route === "plan" && plan ? { choices: plan.choices, onShowPlan: showPlan } : null;
        return <AutomationForm {...settings} route={route} agents={agents} reviewer={route === "direct" ? reviewer : null} planModels={planModels} blockedReason={route === "plan" && plan?.dirty ? UNSAVED_PLAN_REASON : null} onClose={close} />;
      }}
    </StartFormDialog>
  ) : null;
  return (
    <>
      <Button ref={trigger} type="button" size="sm" variant="outline" className={className} onClick={(event) => setOpened({ host: event.currentTarget.closest("dialog") })}>{label}</Button>
      {dialog && opened?.host ? createPortal(dialog, opened.host) : dialog}
    </>
  );
}

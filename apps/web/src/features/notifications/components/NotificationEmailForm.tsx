"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CHANGE_EMAIL_LABEL, EMAIL_FIELD_LABEL, EMAIL_FIELD_PLACEHOLDER, SAVING_LABEL, SEND_CONFIRMATION_LABEL } from "../notificationsCopy";
import type { NotificationSettingsState } from "../hooks/useNotificationSettings";

const EMAIL_FORM_LABEL = "Cadastro do e-mail";
const EMAIL_FIELD_ID = "notification-email";
const EMAIL_MESSAGE_ID = "notification-email-message";
const FIELD_CLASS = "h-10 rounded-lg border border-line bg-surface px-3 text-[15px] disabled:opacity-40";

export function NotificationEmailForm({ state }: { state: NotificationSettingsState }) {
  const [email, setEmail] = useState("");
  const { settings, busy } = state;
  const message = state.messageFor("email");
  const disabled = busy || !settings.configured;
  function submit(event: FormEvent) {
    event.preventDefault();
    void state.saveEmail(email);
  }
  const submitLabel = settings.state === "none" ? SEND_CONFIRMATION_LABEL : CHANGE_EMAIL_LABEL;
  return (
    <form onSubmit={submit} noValidate aria-label={EMAIL_FORM_LABEL} className="flex flex-col gap-3 rounded-xl border border-line bg-raised p-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-48 flex-1 flex-col gap-2">
          <label htmlFor={EMAIL_FIELD_ID} className="text-sm font-medium">{EMAIL_FIELD_LABEL}</label>
          <input id={EMAIL_FIELD_ID} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={EMAIL_FIELD_PLACEHOLDER} disabled={disabled} aria-invalid={message ? true : undefined} aria-describedby={message ? EMAIL_MESSAGE_ID : undefined} className={FIELD_CLASS} />
        </div>
        <Button type="submit" disabled={disabled}>{busy ? SAVING_LABEL : submitLabel}</Button>
      </div>
      {message && <p id={EMAIL_MESSAGE_ID} role="alert" className="text-sm text-destructive">{message}</p>}
    </form>
  );
}

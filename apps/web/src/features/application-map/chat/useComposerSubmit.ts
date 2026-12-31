import type { FormEvent, KeyboardEvent } from "react";

export const MESSAGE_MAX = 4000;

export function useComposerSubmit(ready: boolean, onSend: () => void) {
  function submit(event: FormEvent) {
    event.preventDefault();
    if (ready) onSend();
  }
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    submit(event);
  }
  return { submit, onKeyDown };
}

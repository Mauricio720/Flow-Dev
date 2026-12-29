"use client";

import { useRef } from "react";

export function useReturnFocus() {
  const target = useRef<HTMLInputElement>(null);
  const redirected = useRef(false);
  const redirect = () => {
    redirected.current = true;
  };
  const onCloseAutoFocus = (event: Event) => {
    if (!redirected.current) return;
    redirected.current = false;
    event.preventDefault();
    target.current?.focus({ preventScroll: true });
  };
  return { target, redirect, onCloseAutoFocus };
}

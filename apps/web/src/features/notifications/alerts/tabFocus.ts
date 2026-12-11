export function isTabFocused() {
  return document.visibilityState === "visible" && document.hasFocus();
}

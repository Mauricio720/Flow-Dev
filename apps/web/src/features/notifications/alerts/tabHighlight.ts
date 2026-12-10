import { applyBadgeFavicon, restoreFavicon } from "./badgeFavicon";

const BLINK_INTERVAL_MS = 1_000;
const BADGE_TITLE_PATTERN = /^\(\d+\) Nova notificação$/;

let originalTitle = "";

export type TabHighlight = { start: (unread: number) => void; setUnread: (unread: number) => void; stop: () => void };

export function createTabHighlight(): TabHighlight {
  let timer: number | null = null;
  let count = 0;
  const blink = () => {
    applyBadgeFavicon();
    toggleTitle(count);
  };
  const start = (unread: number) => {
    count = unread;
    if (timer !== null) return;
    blink();
    timer = window.setInterval(blink, BLINK_INTERVAL_MS);
  };
  const stop = () => {
    if (timer === null) return;
    window.clearInterval(timer);
    timer = null;
    restoreTitle();
    restoreFavicon();
  };
  return { start, setUnread: (unread) => { count = unread; }, stop };
}

function toggleTitle(unread: number) {
  if (BADGE_TITLE_PATTERN.test(document.title)) return restoreTitle();
  originalTitle = document.title;
  document.title = `(${Math.max(unread, 1)}) Nova notificação`;
}

function restoreTitle() {
  if (BADGE_TITLE_PATTERN.test(document.title)) document.title = originalTitle;
}

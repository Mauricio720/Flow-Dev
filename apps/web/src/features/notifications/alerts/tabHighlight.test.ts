import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTabHighlight } from "./tabHighlight";

const ORIGINAL_TITLE = "Flow Dev";
const ORIGINAL_ICON = "/favicon.ico";
const BADGE_TITLE = "(2) Nova notificação";

const iconHref = () => document.querySelector("link[rel=icon]")?.getAttribute("href");

describe("V-06i the highlighted tab", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.title = ORIGINAL_TITLE;
    document.head.insertAdjacentHTML("beforeend", `<link rel="icon" href="${ORIGINAL_ICON}" type="image/x-icon">`);
  });
  afterEach(() => document.querySelectorAll("link[rel=icon]").forEach((link) => link.remove()));

  it("alternates the title every second with the badge favicon until stopped", () => {
    const highlight = createTabHighlight();
    highlight.start(2);
    const titles = [document.title];
    for (let second = 0; second < 3; second += 1) {
      vi.advanceTimersByTime(1_000);
      titles.push(document.title);
    }
    expect(titles).toEqual([BADGE_TITLE, ORIGINAL_TITLE, BADGE_TITLE, ORIGINAL_TITLE]);
    expect(iconHref()).toMatch(/^data:image\/svg\+xml,/);
    vi.advanceTimersByTime(1_000);
    highlight.stop();
    expect(document.title).toBe(ORIGINAL_TITLE);
    expect(iconHref()).toBe(ORIGINAL_ICON);
    expect(document.querySelector("link[rel=icon]")?.getAttribute("type")).toBe("image/x-icon");
    vi.advanceTimersByTime(3_000);
    expect(document.title).toBe(ORIGINAL_TITLE);
  });

  it("shows the latest counter on the next blink", () => {
    const highlight = createTabHighlight();
    highlight.start(1);
    highlight.setUnread(3);
    vi.advanceTimersByTime(2_000);
    expect(document.title).toBe("(3) Nova notificação");
    highlight.stop();
  });

  it("adds a badge favicon when the page has none and removes it afterwards", () => {
    document.querySelectorAll("link[rel=icon]").forEach((link) => link.remove());
    const highlight = createTabHighlight();
    highlight.start(2);
    expect(iconHref()).toMatch(/^data:image\/svg\+xml,/);
    highlight.stop();
    expect(document.querySelector("link[rel=icon]")).toBeNull();
  });
});

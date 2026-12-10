import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { OPENED_MESSAGE, barButton, manualTestGet, mountManualTestTab, openMutate, openedOf } from "@/test/manualTestTab";
import type { ManualTestOpened } from "../manualTestContract";

beforeEach(() => {
  openMutate.mockReset();
  manualTestGet.mockReset();
});

describe("ManualTestOpenButton focus", () => {
  it("keeps the keyboard focus on the button during and after the opening", async () => {
    let answer: (value: ManualTestOpened) => void = () => undefined;
    openMutate.mockReturnValueOnce(new Promise<ManualTestOpened>((resolve) => { answer = resolve; }));
    await mountManualTestTab();
    barButton().focus();
    await userEvent.keyboard("{Enter}");
    expect(barButton().disabled).toBe(false);
    expect(barButton().getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(barButton());
    answer(openedOf());
    expect(await screen.findByText(OPENED_MESSAGE)).toBeTruthy();
    expect(barButton().hasAttribute("aria-disabled")).toBe(false);
    expect(document.activeElement).toBe(barButton());
  });
});

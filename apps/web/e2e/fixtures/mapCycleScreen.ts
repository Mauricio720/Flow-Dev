import type { Page } from "@playwright/test";

export const AGENT_TIMEOUT = { timeout: 30_000 };
export const ISSUE_NUMBER = 42;

export const mapSection = (page: Page) => page.getByRole("region", { name: "Mapa", exact: true });
export const targetCard = (page: Page, name: string) => mapSection(page).getByRole("listitem", { name: new RegExp(`^${name} `) });

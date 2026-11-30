import { expect } from "@playwright/test";
import type { FakeResendEmail } from "../fakeResend/fakeResendServer";
import { fakeResendUrl } from "./environment";

const SENT_EMAILS_URL = `${fakeResendUrl}/__emails`;
const CONFIRMATION_LINK = /https?:\/\/[^\s"'<>]+\/settings\/notifications\/confirm\?token=[0-9a-f]{64}/;

async function sentEmails(): Promise<FakeResendEmail[]> {
  return (await fetch(SENT_EMAILS_URL)).json() as Promise<FakeResendEmail[]>;
}

export async function confirmationLinkSentTo(address: string) {
  let found: string | null = null;
  await expect.poll(async () => {
    const email = (await sentEmails()).find((sent) => sent.to.includes(address));
    found = email ? CONFIRMATION_LINK.exec(email.text)?.[0] ?? null : null;
    return found;
  }, { timeout: 30_000 }).not.toBeNull();
  return found as unknown as string;
}

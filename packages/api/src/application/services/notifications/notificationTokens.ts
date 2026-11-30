import { createHash, createHmac, randomBytes } from "node:crypto";

type TokenInput = { secret: string; userId: string };
type ConfirmationTokenInput = TokenInput & { nonce: string };
const CONFIRM_PURPOSE = "confirm";
const UNSUBSCRIBE_PURPOSE = "unsubscribe";
const NONCE_BYTES = 32;

export function generateNotificationNonce() {
  return randomBytes(NONCE_BYTES).toString("hex");
}

export function confirmationToken(input: ConfirmationTokenInput) {
  return derive(input.secret, `${CONFIRM_PURPOSE}:${input.userId}:${input.nonce}`);
}

export function unsubscribeToken(input: TokenInput) {
  return derive(input.secret, `${UNSUBSCRIBE_PURPOSE}:${input.userId}`);
}

export function hashNotificationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function derive(secret: string, payload: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

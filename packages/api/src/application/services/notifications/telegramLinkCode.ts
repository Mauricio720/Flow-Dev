import { createHash, randomBytes } from "node:crypto";

export function generateTelegramLinkCode() {
  return randomBytes(24).toString("base64url");
}

export function hashTelegramLinkCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

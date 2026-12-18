import { createHash, createHmac } from "node:crypto";
import type { BrowserContext } from "@playwright/test";
import { e2eAuthSecret } from "./environment";

export const SESSION_COOKIE = "better-auth.session_token";

export function signedSessionValue(token: string) {
  const signature = createHmac("sha256", e2eAuthSecret ?? "").update(token).digest("base64");
  return encodeURIComponent(`${token}.${signature}`);
}

const CLIENT_ADDRESS_HEADER = "x-forwarded-for";
const CLIENT_ADDRESS_PREFIX = "10";

function clientAddressOf(token: string) {
  const [first, second, third] = createHash("sha256").update(token).digest();
  return [CLIENT_ADDRESS_PREFIX, first, second, third].join(".");
}

export async function signIn(context: BrowserContext, sessionToken: string, baseURL: string) {
  await context.setExtraHTTPHeaders({ [CLIENT_ADDRESS_HEADER]: clientAddressOf(sessionToken) });
  await context.addCookies([{ name: SESSION_COOKIE, value: signedSessionValue(sessionToken), url: baseURL, httpOnly: true, sameSite: "Lax" }]);
}

import type { FullConfig } from "@playwright/test";
import { startFakeGithub } from "./fakeGithub/fakeGithubServer";
import { startFakeResend } from "./fakeResend/fakeResendServer";
import { start as startFakeTelegram } from "./fakeTelegram/fakeTelegramServer";
import { startNotificationWorker } from "./notificationWorkerSetup";
import { comprehensionScenario } from "./fixtures/comprehensionScenario";
import { startComprehensionWorker } from "./fixtures/comprehensionWorker";
import { mapChatScenario } from "./fixtures/mapChatScripts";
import { startMapChatWorker } from "./fixtures/mapChatWorker";
import { e2eConfigured, e2eDatabaseUrl, e2eResendApiKey, fakeGithubPort, fakeResendPort, fakeTelegramPort } from "./fixtures/environment";
import { startSessionWorker } from "./sessionWorkerSetup";
import { warmUpServer } from "./warmUpServer";

export default async function globalSetup(config: FullConfig) {
  if (!e2eConfigured) return undefined;
  const baseURL = String(config.projects[0]?.use.baseURL ?? "");
  const stopFakeGithub = await startFakeGithub(e2eDatabaseUrl ?? "", fakeGithubPort);
  const stopFakeResend = await startFakeResend(fakeResendPort, e2eResendApiKey);
  const fakeTelegram = await startFakeTelegram(fakeTelegramPort);
  const stopWorker = await startSessionWorker(baseURL);
  const stopNotificationWorker = startNotificationWorker(baseURL);
  const stopComprehensionWorker = await startComprehensionWorker(baseURL, comprehensionScenario());
  const stopMapChatWorker = await startMapChatWorker(baseURL, mapChatScenario());
  await warmUpServer(baseURL);
  return async () => {
    await stopMapChatWorker();
    await stopComprehensionWorker();
    await stopNotificationWorker?.();
    await stopWorker?.();
    await stopFakeResend();
    await fakeTelegram.stop();
    await stopFakeGithub();
  };
}

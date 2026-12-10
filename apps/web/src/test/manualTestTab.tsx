import { render, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import { SessionDialogScope } from "@/features/issues/assigned-work/components/SessionDialogScope";
import { StageTabs } from "@/features/issues/assigned-work/components/StageTabs";
import { useManualTestTab } from "@/features/issues/assigned-work/hooks/useManualTestTab";
import type { ManualTestOpened, ManualTestView } from "@/features/issues/assigned-work/manualTestContract";
import { trpc } from "@/lib/trpc/client";
import { detailWith, sessionOf } from "./execution";
import { MANUAL_TEST_SESSION_ID, MANUAL_TEST_URL, manualTestViewOf } from "./manualTest";

export const manualTestGet = vi.mocked(trpc.manualTest.get.query);
export const openMutate = vi.mocked(trpc.manualTest.open.mutate);
export const BAR = { name: "Estado e ações da etapa" };
export const BUTTON = { name: "Abrir para testar" };
export const OPENED_MESSAGE = `Terminal aberto. O navegador abre quando ${MANUAL_TEST_URL} responder.`;
const SESSIONS = [sessionOf({ id: MANUAL_TEST_SESSION_ID, runtime: "flow_dev", purpose: "manual_test", status: "ended" })];

function Host({ reader }: { reader: boolean }) {
  const detail = detailWith(SESSIONS);
  const { tab } = useManualTestTab({ detail, enabled: true, reader, refresh: async () => undefined });
  if (!tab) return <p>sem aba</p>;
  return <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={SESSIONS} reader={reader}><StageTabs tabs={[tab]} current={tab.id} canAct={!reader} /></SessionDialogScope>;
}

export async function mountManualTestTab(view: ManualTestView = manualTestViewOf(), reader = false) {
  manualTestGet.mockResolvedValue(view);
  render(<Host reader={reader} />);
  await screen.findByRole("region", BAR);
}

export const openedOf = (patch: Partial<ManualTestOpened> = {}): ManualTestOpened => ({ steps: ["pnpm install", "pnpm db:migrate", "pnpm dev"], url: MANUAL_TEST_URL, notices: [], ...patch });
export const barButton = () => within(screen.getByRole("region", BAR)).getByRole("button", BUTTON) as HTMLButtonElement;

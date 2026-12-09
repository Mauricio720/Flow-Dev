import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { detailWith, sessionOf } from "@/test/execution";
import { PUBLISH_SESSION_ID } from "@/test/publication";
import { taskApi } from "@/test/taskApi";
import type { PublicationStageView } from "@/features/issues/assigned-work/publicationContract";
import { usePublicationTab } from "@/features/issues/assigned-work/hooks/usePublicationTab";
import { SessionDialogScope } from "@/features/issues/assigned-work/components/SessionDialogScope";
import { StageTabs } from "@/features/issues/assigned-work/components/StageTabs";

const SESSIONS = [sessionOf({ id: PUBLISH_SESSION_ID, runtime: "flow_dev" })];
export const ACTION_LABELS = ["Publicar", "Tentar de novo", "Publicar de novo", "Remover worktree"];

const refresh = async () => undefined;

function Host({ reader }: { reader: boolean }) {
  const detail = detailWith(SESSIONS);
  const { tab } = usePublicationTab({ detail, enabled: true, reader, refresh });
  return (
    <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={SESSIONS} reader={reader}>
      {tab ? <StageTabs tabs={[tab]} current={tab.id} canAct /> : null}
    </SessionDialogScope>
  );
}

export async function mountPublication(view: PublicationStageView, reader = false) {
  taskApi.publication.get.query.mockResolvedValue(view);
  render(<Host reader={reader} />);
  await act(async () => undefined);
}

export const buttonNames = () => screen.queryAllByRole("button").map((button) => button.textContent);
export const actionButtons = () => buttonNames().filter((name) => ACTION_LABELS.includes(name ?? ""));
export const publicationBarRegion = () => screen.getByRole("region", { name: "Estado e ações da etapa" });
export const openPublishDialog = async (name: string) => {
  await userEvent.click(within(publicationBarRegion()).getByRole("button", { name }));
  return screen.getByRole("dialog", { name });
};

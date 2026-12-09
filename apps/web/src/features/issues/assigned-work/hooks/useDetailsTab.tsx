import type { WorkSnapshot } from "../contract";
import { DETAILS_TAB_ID, DETAILS_TAB_LABEL, type StageTab } from "../stageTabs";
import { WorkDetailsTab } from "../components/WorkDetailsTab";
import { DETAILS_LEGEND, NOT_STARTED_NOTE, NOT_STARTED_TITLE } from "../workCopy";
import { workStarted } from "../workStarted";

type Input = { snapshot: WorkSnapshot; projectId: string };

function detailsBar(snapshot: WorkSnapshot): StageTab["bar"] {
  const unplanned = snapshot.detail.planning.status === null && !workStarted(snapshot);
  return unplanned ? { headline: NOT_STARTED_TITLE, detail: NOT_STARTED_NOTE } : { headline: DETAILS_LEGEND };
}

export function useDetailsTab({ snapshot, projectId }: Input): StageTab {
  const panel = <WorkDetailsTab snapshot={snapshot} projectId={projectId} />;
  return { id: DETAILS_TAB_ID, label: DETAILS_TAB_LABEL, state: null, panel, bar: detailsBar(snapshot), caption: DETAILS_LEGEND };
}

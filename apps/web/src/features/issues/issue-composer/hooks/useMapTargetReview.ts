"use client";

import { useState } from "react";
import { useProjectMap } from "../../map-targets/useProjectMap";
import type { TaskDetail } from "../contract";
import { mapGate } from "../reviewGate";
import type { DraftEditor } from "./useDraftEditor";
import type { Publication } from "./usePublication";

type Input = { detail: TaskDetail; projectId: string; editor: DraftEditor; publication: Publication };

export function useMapTargetReview({ detail, projectId, editor, publication }: Input) {
  const refusal = publication.state.status === "failed" ? publication.state.failure.reason : null;
  const projectMap = useProjectMap(projectId, `${detail.task.version}:${refusal ?? ""}`);
  const [pickerFocus, setPickerFocus] = useState(false);
  const gate = mapGate({ map: projectMap.map, requiresMapTarget: detail.requiresMapTarget, targets: editor.draft.mapTargets });
  function fix() {
    editor.setEditing(true);
    setPickerFocus(true);
  }
  return { gate, fix, context: { projectMap, pickerFocus, onPickerFocused: () => setPickerFocus(false) } };
}

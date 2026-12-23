import type { DragEvent } from "react";

const FILE_DRAG_TYPE = "Files";

export function takeFiles(event: { preventDefault: () => void }, source: FileList) {
  const files = [...source];
  if (files.length) event.preventDefault();
  return files;
}

export function chosenFiles(input: HTMLInputElement) {
  const files = [...(input.files ?? [])];
  input.value = "";
  return files;
}

export function acceptFileDrag(event: DragEvent<HTMLElement>) {
  if (event.dataTransfer.types.includes(FILE_DRAG_TYPE)) event.preventDefault();
}

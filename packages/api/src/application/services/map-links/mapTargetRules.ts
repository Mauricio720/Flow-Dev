export const MAX_MAP_TARGETS = 20;
export const MAX_MAP_INTENT = 500;

export function normalizeIntent(intent: string, fallback: string) {
  return (intent.trim() ? intent : fallback).slice(0, MAX_MAP_INTENT);
}

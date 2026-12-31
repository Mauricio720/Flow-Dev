import { useRef, useState } from "react";
import type { MapChatRead } from "../mapContract";
import { announcement, settledId } from "./chatOutcome";

export function useSettledAnnouncement(onSettled: () => void) {
  const [announced, setAnnounced] = useState("");
  const settled = useRef<string | null | undefined>(undefined);
  function observe(next: MapChatRead) {
    if (next.active) setAnnounced("");
    const id = settledId(next);
    const isNews = settled.current !== undefined && id !== null && id !== settled.current;
    settled.current = id ?? settled.current ?? null;
    if (!isNews) return;
    setAnnounced(announcement(next));
    onSettled();
  }
  return { announced, observe };
}

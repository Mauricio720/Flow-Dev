"use client";

import { useEffect, useRef, useState } from "react";
import type { ActionResult } from "../sessionContract";
import { revealElement } from "./conversationScrollDom";
import type { SessionActions } from "./useSessionActions";

export function useConversationFollow(actions: SessionActions, loaded: boolean) {
  const endRef = useRef<HTMLDivElement>(null);
  const [followRequest, setFollowRequest] = useState(0);
  const follow = <Args extends unknown[]>(call: (...args: Args) => Promise<ActionResult>) => async (...args: Args) => {
    const result = await call(...args);
    if (!result) setFollowRequest((count) => count + 1);
    return result;
  };
  useEffect(() => {
    if (loaded) revealElement(endRef.current);
  }, [loaded, followRequest]);
  const followingActions: SessionActions = { ...actions, send: follow(actions.send), answer: follow(actions.answer), decide: follow(actions.decide) };
  return { endRef, followRequest, actions: followingActions };
}

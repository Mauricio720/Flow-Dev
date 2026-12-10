"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";

export function useSessionUserId(retryKey: unknown) {
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    if (userId) return;
    let active = true;
    void readUserId().then((id) => {
      if (active) setUserId(id);
    });
    return () => {
      active = false;
    };
  }, [userId, retryKey]);
  return userId;
}

async function readUserId() {
  try {
    const session = await authClient.getSession();
    return session?.data?.user.id ?? null;
  } catch {
    return null;
  }
}

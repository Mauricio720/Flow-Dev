"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { REVOKED_ACCESS_PATH } from "@/lib/navigation/projectRoutes";

export function useRevokedRedirect(revoked: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (revoked) router.replace(REVOKED_ACCESS_PATH);
  }, [revoked, router]);
}

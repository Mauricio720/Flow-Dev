import { trpc } from "@/lib/trpc/client";
import type { ManualTestScope } from "./manualTestContract";

export const fetchManualTest = (scope: ManualTestScope) => trpc.manualTest.get.query(scope);
export const openManualTest = (scope: ManualTestScope) => trpc.manualTest.open.mutate(scope);

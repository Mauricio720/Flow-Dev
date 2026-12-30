import { createContext } from "react";
import type { RegressionTab } from "./hooks/useRegressionTab";
import type { RegressionGetView } from "./regressionContract";
import type { AgentOption } from "./terminalContract";

export type RegressionRerun = { view: RegressionGetView; agents: AgentOption[]; start: RegressionTab["start"] };

export const RegressionRerunContext = createContext<RegressionRerun | null>(null);

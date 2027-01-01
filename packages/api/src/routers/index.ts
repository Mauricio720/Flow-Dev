import { router } from "../trpc";
import { healthRouter } from "./health";
import { projectsRouter } from "./projects";
import { accessRouter } from "./access";
import { tasksRouter } from "./tasks";
import { assignedIssuesRouter } from "./assignedIssues";
import { issueDeletionRouter } from "./issueDeletion";
import { agentAccountsRouter } from "./agentAccounts";
import { notificationsRouter } from "./notifications";
import { createManualTestRouter } from "./manualTest";
import { createComprehensionRouter } from "./comprehension";
import { createSkillHumanRouter } from "./skillHuman";
import { createApplicationMapRouter } from "./applicationMap";
import { createMapLinksRouter } from "./mapLinks";

export const appRouter = router({ health: healthRouter, projects: projectsRouter, access: accessRouter, tasks: tasksRouter, assignedIssues: assignedIssuesRouter, issueDeletion: issueDeletionRouter, agentAccounts: agentAccountsRouter, notifications: notificationsRouter, manualTest: createManualTestRouter(), comprehension: createComprehensionRouter(), skillHuman: createSkillHumanRouter(), applicationMap: createApplicationMapRouter(), mapLinks: createMapLinksRouter() });
export type AppRouter = typeof appRouter;

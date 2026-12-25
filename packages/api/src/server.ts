// Server-only entry: router runtime, context factory and caller. Never import from client code.
export { appRouter } from "./routers/index";
export { createContext, type Context } from "./context";
export { createCallerFactory } from "./trpc";
export { db, sql, requireDatabase } from "./infra/database/client";
export * from "./infra/database/schema";
export { destinationProjectId, normalizeDestination } from "./application/auth/destination";
export { createProductionRepositoryOAuthController } from "./infra/composition";
export { createProductionTasksController, createProductionTranscriptionController } from "./infra/composition";
export { createProductionTaskImageController } from "./infra/taskImageComposition";
export { createProductionQaImageController } from "./infra/qaImageComposition";
export { createProductionComprehensionImageController } from "./infra/comprehensionComposition";
export { listComprehensionExamples, readComprehensionExample } from "./infra/comprehension/exampleReader";
export { createProductionTerminalAttachmentController } from "./infra/terminalAttachmentComposition";
export { createProductionTerminalEventController } from "./infra/terminalEventComposition";
export { attachmentFailureOf } from "./controllers/terminalAttachmentController";
export { attachmentFailureMessage } from "./application/services/terminal/terminalAttachmentErrors";
export { oauthFailure } from "./controllers/repositoryOAuthController";

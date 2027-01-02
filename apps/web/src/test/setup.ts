import "./setupNavigation";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

const emptyComprehension = vi.hoisted(() => async () => ({
  source: { title: "documento.md", profile: { id: "generic", roles: [] }, files: [], unread: [], relations: [], blocked: null },
  state: "none",
  experience: null,
  request: null,
}));

vi.mock("@/lib/trpc/client", () => ({
  trpc: {
    mapLinks: { byTask: { query: vi.fn(async () => ({ items: [], mapHasItems: false, canEdit: true })) }, byItem: { query: vi.fn(async () => ({ items: [], nextCursor: null })) }, add: { mutate: vi.fn(async () => ({})) }, update: { mutate: vi.fn(async () => ({})) }, remove: { mutate: vi.fn(async () => ({})) } },
    mapGuides: { byEntity: { query: vi.fn(async () => ({ items: [], canEdit: true })) }, options: { query: vi.fn(async () => ({ kind: "ready", items: [] })) }, add: { mutate: vi.fn(async () => ({})) }, remove: { mutate: vi.fn(async () => ({})) } },
    mapContext: { byTask: { query: vi.fn(async () => ({ versions: [] })) }, content: { query: vi.fn(async () => ({ content: "" })) } },
    mapReconciliation: { get: { query: vi.fn(async () => ({ situation: { state: "not_required", pendingTargets: 0 }, targets: [], notes: [], reconciliation: null, run: null, canDecide: false })) }, decide: { mutate: vi.fn(async () => ({})) }, adjust: { mutate: vi.fn(async () => ({})) }, retry: { mutate: vi.fn(async () => ({})) }, conclude: { mutate: vi.fn(async () => ({})) } },
    skillHuman: { catalog: { query: vi.fn() } },
    applicationMap: { view: { query: vi.fn() }, history: { query: vi.fn() }, chat: { query: vi.fn() }, send: { mutate: vi.fn() }, startReading: { mutate: vi.fn() }, retry: { mutate: vi.fn() }, cancel: { mutate: vi.fn() }, confirmRemoval: { mutate: vi.fn() }, discardRemoval: { mutate: vi.fn() }, movePositions: { mutate: vi.fn() } },
    comprehension: { view: { query: vi.fn(emptyComprehension) }, ensure: { mutate: vi.fn() }, generate: { mutate: vi.fn() }, cancel: { mutate: vi.fn() }, redoIllustration: { mutate: vi.fn() } },
    manualTest: { get: { query: vi.fn() }, open: { mutate: vi.fn() } },
    agentAccounts: { list: { query: vi.fn() }, limits: { query: vi.fn() }, create: { mutate: vi.fn() }, rename: { mutate: vi.fn() }, verify: { mutate: vi.fn() }, remove: { mutate: vi.fn() } },
    issueDeletion: { preview: { query: vi.fn(async () => ({ canDelete: false })) }, start: { mutate: vi.fn() }, status: { query: vi.fn() }, retry: { mutate: vi.fn() } },
    notifications: { settings: { get: { query: vi.fn() }, saveEmail: { mutate: vi.fn() }, resendConfirmation: { mutate: vi.fn() }, confirm: { mutate: vi.fn() }, updateChannel: { mutate: vi.fn() }, updateAlerts: { mutate: vi.fn() } }, telegram: { createLink: { mutate: vi.fn() }, unlink: { mutate: vi.fn() } }, inbox: { unreadCount: { query: vi.fn() }, list: { query: vi.fn() }, markRead: { mutate: vi.fn() }, markAllRead: { mutate: vi.fn() } }, unsubscribe: { mutate: vi.fn() } },
    assignedIssues: {
      list: { query: vi.fn() },
      byIssue: { query: vi.fn() },
      claim: { mutate: vi.fn() },
      claimStatus: { query: vi.fn() },
      reconcileClaim: { mutate: vi.fn() },
      active: { query: vi.fn() },
      byTask: { query: vi.fn() },
    },
    projects: {
      list: { query: vi.fn() },
      byId: { query: vi.fn() },
      select: { mutate: vi.fn() },
      connectionStates: { query: vi.fn() },
      repositoryContext: { query: vi.fn() },
      repositoryCandidates: { query: vi.fn() },
      repositoryPreview: { query: vi.fn() },
      create: { mutate: vi.fn() },
      updateDetails: { mutate: vi.fn() },
      updateBoard: { mutate: vi.fn() },
      agentSettings: { get: { query: vi.fn() }, update: { mutate: vi.fn() } },
      localCheckout: { get: { query: vi.fn() }, save: { mutate: vi.fn() }, remove: { mutate: vi.fn() }, pickFolder: { mutate: vi.fn() } },
    },
    tasks: {
      list: { query: vi.fn() },
      byId: { query: vi.fn() },
      messages: { query: vi.fn() },
      submission: { query: vi.fn() },
      preview: { query: vi.fn() },
      start: { mutate: vi.fn() },
      send: { mutate: vi.fn() },
      saveDraft: { mutate: vi.fn() },
      resolveRefinement: { mutate: vi.fn() },
      retryGeneration: { mutate: vi.fn() },
      publish: { mutate: vi.fn() },
      acceptMapEntity: { mutate: vi.fn() },
      reconcilePublication: { mutate: vi.fn() },
      terminal: { preflight: { query: vi.fn() }, open: { mutate: vi.fn() } },
      machine: { preview: { query: vi.fn() }, transfer: { mutate: vi.fn() } },
      session: { timeline: { query: vi.fn() }, send: { mutate: vi.fn() }, answerQuestion: { mutate: vi.fn() }, decidePermission: { mutate: vi.fn() }, decideRouteSwitch: { mutate: vi.fn() }, decideCriteria: { mutate: vi.fn() }, interrupt: { mutate: vi.fn() }, end: { mutate: vi.fn() } },
      artifacts: { list: { query: vi.fn() }, get: { query: vi.fn() } },
      automation: { get: { query: vi.fn() }, start: { mutate: vi.fn() }, pause: { mutate: vi.fn() }, resume: { mutate: vi.fn() }, update: { mutate: vi.fn() }, cancel: { mutate: vi.fn() } },
      executionReview: { get: { query: vi.fn() }, accept: { mutate: vi.fn() }, guide: { mutate: vi.fn() } },
      taskSet: { get: { query: vi.fn() } },
      plan: { get: { query: vi.fn() }, save: { mutate: vi.fn() }, run: { start: { mutate: vi.fn() }, pause: { mutate: vi.fn() }, resume: { mutate: vi.fn() } } },
      review: { get: { query: vi.fn() }, start: { mutate: vi.fn() }, request: { mutate: vi.fn() }, content: { query: vi.fn(async () => ({ report: { markdown: "" }, summary: { reason: null, findings: [], pending: null } })) } },
      qa: { get: { query: vi.fn() }, start: { mutate: vi.fn() }, request: { mutate: vi.fn() }, content: { query: vi.fn() }, plan: { query: vi.fn() }, bugs: { query: vi.fn() } },
      regression: { get: { query: vi.fn() }, start: { mutate: vi.fn() }, request: { mutate: vi.fn() }, content: { query: vi.fn() } },
      publication: { get: { query: vi.fn() }, time: { query: vi.fn() }, start: { mutate: vi.fn() } },
      worktree: { choose: { mutate: vi.fn() }, remove: { mutate: vi.fn() } },
      workAccounts: { get: { query: vi.fn() }, set: { mutate: vi.fn() }, limits: { query: vi.fn() }, sessionLimits: { query: vi.fn() }, getFailover: { query: vi.fn() }, setFailover: { mutate: vi.fn() } },
      planning: {
        start: { mutate: vi.fn() },
        retry: { mutate: vi.fn() },
        replan: { mutate: vi.fn() },
        selectRoute: { mutate: vi.fn() },
        approve: { mutate: vi.fn() },
        submission: { query: vi.fn() },
      },
    },
  },
}));

vi.mock("@/lib/auth/client", () => ({ authClient: { signOut: vi.fn(), getSession: vi.fn() } }));


afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
});

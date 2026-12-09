import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { T } from "@/test/tasks";
import { viewOf } from "@/test/work";
import { ClaimBadge } from "./ClaimBadge";

const claimOf = (state: "unclaimed" | "pending" | "uncertain" | "failed" | "claimed") => ({ taskId: T, state, operatorId: null, reason: null });

describe("ClaimBadge", () => {
  it("V-09a says Reivindicada · você for the operator who claimed it", () => {
    render(<ClaimBadge view={viewOf({ viewerCanOperate: true })} />);
    expect(screen.getByText("Reivindicada · você")).toBeDefined();
    expect(screen.queryByText("Somente leitura")).toBeNull();
  });

  it("V-09a says it was claimed by another person of the project", () => {
    render(<ClaimBadge view={viewOf({ viewerCanOperate: false })} />);
    expect(screen.getByText("Reivindicada · outra pessoa do projeto")).toBeDefined();
  });

  it("V-09b adds Somente leitura beside the badge for who cannot operate", () => {
    render(<ClaimBadge view={viewOf({ viewerCanOperate: false })} />);
    expect(screen.getByText("Somente leitura")).toBeDefined();
  });

  it("V-09b keeps the claim state label when the work is not claimed", () => {
    render(<ClaimBadge view={viewOf({ viewerCanOperate: false, claim: claimOf("pending") })} />);
    expect(screen.getByText("Reivindicação pendente")).toBeDefined();
    expect(screen.getByText("Somente leitura")).toBeDefined();
    expect(screen.queryByText(/Reivindicada/)).toBeNull();
  });
});

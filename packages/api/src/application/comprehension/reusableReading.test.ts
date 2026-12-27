import { describe, expect, it } from "vitest";
import type { StoredKnowledge } from "../database/dao/comprehensionWorkerDao";
import { DOCUMENT_PROFILES } from "./profiles";
import { reusableReading } from "./reusableReading";

const read = (roles?: string[]) => ({ version: 2, units: [], roles }) as unknown as StoredKnowledge;
const steppedProfiles = DOCUMENT_PROFILES.filter(({ steps }) => steps);
const generic = DOCUMENT_PROFILES.find(({ steps }) => !steps)!;
const idsOf = ({ roles }: { roles: { id: string }[] }) => roles.map(({ id }) => id);

describe("reusableReading", () => {
  it.each(steppedProfiles)("CA-10 reuses in $id only a reading made with the current subjects", (profile) => {
    const current = idsOf(profile);
    const same = read(current);
    expect(reusableReading(same, profile)).toBe(same);
    const reordered = read([...current].reverse());
    expect(reusableReading(reordered, profile)).toBe(reordered);
    for (const roles of [undefined, [], current.slice(1), [...current, "antigo"], ["antigo", ...current.slice(1)]]) expect(reusableReading(read(roles), profile)).toBeNull();
    expect(reusableReading(null, profile)).toBeNull();
  });

  it("CA-16 keeps reusing any reading in a profile without steps", () => {
    const old = read();
    expect(reusableReading(old, generic)).toBe(old);
    expect(reusableReading(null, generic)).toBeNull();
  });
});

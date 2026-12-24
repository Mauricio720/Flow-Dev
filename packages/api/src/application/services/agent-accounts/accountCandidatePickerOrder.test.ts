import { describe, expect, it } from "vitest";
import { AccountCandidatePicker } from "./accountCandidatePicker";
import { account, catalogOf, pickInput, reading, window } from "./accountCandidatePickerSupport";

const picker = new AccountCandidatePicker();
const pessoal = account({ id: "pessoal", label: "Pessoal" });
const trabalho = account({ id: "trabalho", label: "Trabalho", createdAt: "2026-11-02T00:00:00.000Z" });
const extra = account({ id: "extra", label: "Extra", createdAt: "2026-11-03T00:00:00.000Z" });

describe("candidate choice", () => {
  it("V-01e picks the account with most headroom and picks the same twice", () => {
    const input = pickInput({ accounts: [pessoal, trabalho, extra], readings: [reading({ accountId: "trabalho", windows: [window(40)] }), reading({ accountId: "extra", windows: [window(85)] })] });
    expect(picker.pick(input)).toMatchObject({ accountId: "trabalho", label: "Trabalho", headroom: 60 });
    expect(picker.pick(input)).toEqual(picker.pick(input));
  });

  it("V-01f places accounts without reading after read ones but still picks them when the read ones are exhausted", () => {
    const readable = reading({ accountId: "trabalho", windows: [window(95)] });
    expect(picker.pick(pickInput({ accounts: [pessoal, trabalho, extra], readings: [readable] }))?.accountId).toBe("trabalho");
    const exhausted = reading({ accountId: "trabalho", windows: [window(100)] });
    expect(picker.pick(pickInput({ accounts: [pessoal, trabalho, extra], readings: [exhausted] }))?.accountId).toBe("extra");
    expect(picker.pick(pickInput({ accounts: [pessoal], readings: [] }))).toMatchObject({ accountId: null, label: "Login padrão", headroom: null });
  });

  it("V-01g breaks a headroom tie by the oldest account and puts the default login last", () => {
    const readings = ["trabalho", "extra", null].map((accountId) => reading({ accountId, windows: [window(30)] }));
    expect(picker.pick(pickInput({ accounts: [pessoal, extra, trabalho], readings }))?.accountId).toBe("trabalho");
    expect(picker.pick(pickInput({ accounts: [pessoal], readings }))?.accountId).toBeNull();
    expect(picker.pick(pickInput({ accounts: [pessoal, trabalho], left: ["trabalho"], readings }))?.accountId).toBeNull();
  });

  it("V-01h never returns the current account or the ones the chain left and lets the default login be the current one", () => {
    const input = pickInput({ accounts: [pessoal, trabalho, extra], left: ["trabalho", null] });
    expect(picker.pick(input)?.accountId).toBe("extra");
    expect(picker.pick(pickInput({ current: null, accounts: [pessoal] }))?.accountId).toBe("pessoal");
  });

  it("V-01i leaves out Codex accounts whose catalog lacks the session model", () => {
    const codexCatalogs = new Map([["trabalho", catalogOf("gpt-5.5")], ["extra", catalogOf("gpt-5.4")], [null, null]]);
    const codexAccounts = [trabalho, extra].map((item) => ({ ...item, provider: "codex" as const }));
    const input = pickInput({ provider: "codex", model: "gpt-5.5", current: null, accounts: codexAccounts, codexCatalogs });
    expect(picker.pick(input)?.accountId).toBe("trabalho");
    expect(picker.pick({ ...input, left: ["trabalho"], current: "trabalho" })?.accountId).toBeNull();
    expect(picker.pick({ ...input, model: "gpt-9", codexCatalogs: new Map([["trabalho", catalogOf("gpt-5.5")], ["extra", catalogOf("gpt-5.4")], [null, catalogOf("gpt-5.5")]]) })).toBeNull();
  });

  it("V-01j returns null when every account is exhausted or excluded", () => {
    const readings = [pessoal, trabalho, extra].map((item) => reading({ accountId: item.id, windows: [window(100)] }));
    expect(picker.pick(pickInput({ accounts: [pessoal, trabalho, extra], readings: [...readings, reading({ accountId: null, windows: [window(100)] })] }))).toBeNull();
    const loggedOut = { ...trabalho, status: "logged_out" as const };
    const removed = { ...extra, removedAt: new Date() };
    expect(picker.pick(pickInput({ accounts: [loggedOut, removed], left: [null] }))).toBeNull();
  });
});

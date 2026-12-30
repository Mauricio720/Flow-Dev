import { describe, expect, it } from "vitest";
import { gitRemoteFailure } from "./gitRemoteFailure";

describe("gitRemoteFailure", () => {
  it("classifies network, permission and timeout failures without returning stderr", () => {
    expect(gitRemoteFailure({ ok: false, stdout: "", stderr: "Could not resolve host: private.example", exitCode: 128 })).toBe("no_network");
    expect(gitRemoteFailure({ ok: false, stdout: "", stderr: "Permission denied (publickey).", exitCode: 128 })).toBe("no_permission");
    expect(gitRemoteFailure({ ok: false, stdout: "", stderr: "fatal: could not read Username for 'https://github.com': terminal prompts disabled", exitCode: 128 })).toBe("no_permission");
    expect(gitRemoteFailure({ ok: false, stdout: "", stderr: "fatal: repository not found", exitCode: 128 })).toBe("no_permission");
    expect(gitRemoteFailure({ ok: false, stdout: "", stderr: "", timedOut: true })).toBe("timeout");
    expect(gitRemoteFailure({ ok: false, stdout: "", stderr: "fatal: bad ref", exitCode: 128 })).toBe("git_failed");
  });
});

import { describe, expect, it } from "vitest";
import { PROJECTS_PATH, projectMapLevelPath, projectMapPath, projectSkillHumanItemPath, projectSkillHumanPath, projectWorkPath, projectWorkTaskPath, repositoryConnectPath, safeReturnPath } from "./projectRoutes";

const TASK = "00000000-0000-4000-8000-000000000011";

describe("project routes", () => {
  it("builds the work paths", () => {
    expect(projectWorkPath("p1")).toBe("/projects/p1/work");
    expect(projectWorkTaskPath("p1", TASK)).toBe(`/projects/p1/work/${TASK}`);
  });

  it("UT-159 rejects an external return target", () => {
    expect(safeReturnPath(`https://attacker.invalid/work/${TASK}`, PROJECTS_PATH)).toBe(PROJECTS_PATH);
    expect(safeReturnPath("//attacker.invalid/projects/p1/work", PROJECTS_PATH)).toBe(PROJECTS_PATH);
    expect(safeReturnPath("/projects/p1/work/../issues", PROJECTS_PATH)).toBe(PROJECTS_PATH);
    expect(safeReturnPath("/projects\\attacker", PROJECTS_PATH)).toBe(PROJECTS_PATH);
    expect(safeReturnPath(null, PROJECTS_PATH)).toBe(PROJECTS_PATH);
  });

  it("keeps an internal work return target", () => {
    expect(safeReturnPath(`/projects/p1/work/${TASK}`, PROJECTS_PATH)).toBe(`/projects/p1/work/${TASK}`);
    expect(safeReturnPath("/projects/p1/settings", PROJECTS_PATH)).toBe("/projects/p1/settings");
  });

  it("rejects the removed local machine and local project return targets", () => {
    expect(safeReturnPath("/settings/local-machine/pairing/Abc_123-", PROJECTS_PATH)).toBe(PROJECTS_PATH);
    expect(safeReturnPath("/projects/p1/settings/local-project", PROJECTS_PATH)).toBe(PROJECTS_PATH);
  });

  it("V-11n keeps the Skill Human list and item return targets", () => {
    expect(projectSkillHumanPath("p1")).toBe("/projects/p1/skill-human");
    expect(safeReturnPath("/projects/p1/skill-human", PROJECTS_PATH)).toBe("/projects/p1/skill-human");
    expect(safeReturnPath(projectSkillHumanItemPath("p1", "QUdFTlRTLm1k"), PROJECTS_PATH)).toBe("/projects/p1/skill-human/QUdFTlRTLm1k");
  });

  it("V-11n rejects traversal and extra segments under Skill Human", () => {
    expect(safeReturnPath("/projects/p1/skill-human/..", PROJECTS_PATH)).toBe(PROJECTS_PATH);
    expect(safeReturnPath("/projects/p1/skill-human/../settings", PROJECTS_PATH)).toBe(PROJECTS_PATH);
    expect(safeReturnPath("/projects/p1/skill-human/abc/extra", PROJECTS_PATH)).toBe(PROJECTS_PATH);
  });

  it("V-15e keeps the map and level return targets", () => {
    expect(projectMapPath("p1")).toBe("/projects/p1/map");
    expect(safeReturnPath("/projects/p1/map", PROJECTS_PATH)).toBe("/projects/p1/map");
    expect(safeReturnPath(projectMapLevelPath("p1", TASK), PROJECTS_PATH)).toBe(`/projects/p1/map/${TASK}`);
  });

  it("V-15f rejects an external target, traversal and extra segments under the map", () => {
    const rejected = ["https://attacker.invalid/projects/p1/map", "//attacker.invalid/projects/p1/map", "/projects/p1/map/..", "/projects/p1/map/../settings", `/projects/p1/map/${TASK}/extra`];
    expect(rejected.map((target) => safeReturnPath(target, PROJECTS_PATH))).toEqual(rejected.map(() => PROJECTS_PATH));
  });

  it("never forwards an external return target to the repository authorization", () => {
    expect(repositoryConnectPath("https://attacker.invalid/work")).toBe("/api/github-repositories/connect?returnTo=%2Fprojects");
    expect(repositoryConnectPath(`/projects/p1/work/${TASK}`)).toBe(`/api/github-repositories/connect?returnTo=${encodeURIComponent(`/projects/p1/work/${TASK}`)}`);
  });
});

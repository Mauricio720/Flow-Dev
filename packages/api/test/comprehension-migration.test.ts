import { afterEach, describe, expect, it } from "vitest";
import { applyMigration } from "./database";
import { closeTaskFixture, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("0076 comprehension migration", () => {
  it("preserves existing agent settings and accepts skill_human", async () => {
    const setup = await taskFixture();
    const project = setup.project;
    await setup.client`insert into project_agent_settings(project_id, agent, provider, model, effort) values (${project.id}, 'issue_author', 'claude', 'sonnet', 'low'), (${project.id}, 'planning', 'codex', 'gpt-6.1-sol', 'medium')`;
    await applyMigration(setup.client, "0076_comprehension_rollback");
    await applyMigration(setup.client, "0076_comprehension");
    const settings = await setup.client`select agent, provider, model, effort from project_agent_settings where project_id = ${project.id} order by agent`;
    expect(settings).toEqual([{ agent: "issue_author", provider: "claude", model: "sonnet", effort: "low" }, { agent: "planning", provider: "codex", model: "gpt-6.1-sol", effort: "medium" }]);
    await expect(setup.client`insert into project_agent_settings(project_id, agent, provider, model, effort) values (${project.id}, 'skill_human', 'claude', 'sonnet', 'low')`).resolves.toBeDefined();
    await expect(setup.client`insert into project_agent_settings(project_id, agent, provider, model, effort) values (${project.id}, 'unknown', 'claude', 'sonnet', 'low')`).rejects.toThrow();
  });

  it("rolls back new data and cascades project deletion through all four tables", async () => {
    const setup = await taskFixture();
    const project = setup.project;
    const user = { id: setup.ownerId };
    const [experience] = await setup.client`insert into comprehension_experiences(project_id, profile, source_hash, contract_version, source_files) values (${project.id}, 'skill', ${"a".repeat(64)}, 1, '{}') returning id`;
    await setup.client`insert into comprehension_images(experience_id, illustration_key, alt_text, size_bytes, sha256, content) values (${experience.id}, 'diagram', 'A diagram', 1, ${"c".repeat(64)}, ${new Uint8Array([1])})`;
    await setup.client`insert into comprehension_requests(experience_id, source_type, source_ref, kind, host_id, requested_by) values (${experience.id}, 'project-guide', 'ref', 'text', 'machine', ${user.id})`;
    await setup.client`insert into comprehension_openings(user_id, project_id, source_type, source_ref, experience_id) values (${user.id}, ${project.id}, 'project-guide', 'ref', ${experience.id})`;
    await setup.client`delete from projects where id = ${project.id}`;
    const counts = await setup.client`select (select count(*)::int from comprehension_experiences) as experiences, (select count(*)::int from comprehension_requests) as requests, (select count(*)::int from comprehension_images) as images, (select count(*)::int from comprehension_openings) as openings`;
    expect(counts).toEqual([{ experiences: 0, requests: 0, images: 0, openings: 0 }]);
  });

  it("removes comprehension data and skill_human settings on rollback, then reapplies", async () => {
    const setup = await taskFixture();
    const project = setup.project;
    await setup.client`insert into project_agent_settings(project_id, agent, provider, model, effort) values (${project.id}, 'skill_human', 'claude', 'sonnet', 'low')`;
    await setup.client`insert into comprehension_experiences(project_id, profile, source_hash, contract_version, source_files) values (${project.id}, 'skill', ${"b".repeat(64)}, 1, '{}')`;
    await applyMigration(setup.client, "0076_comprehension_rollback");
    const rollback = await setup.client`select to_regclass('comprehension_experiences') as experiences, (select count(*)::int from project_agent_settings where agent = 'skill_human') as skill_settings`;
    expect(rollback).toEqual([{ experiences: null, skill_settings: 0 }]);
    await applyMigration(setup.client, "0076_comprehension");
    const reapplied = await setup.client`select to_regclass('comprehension_experiences') as experiences`;
    expect(reapplied).toEqual([{ experiences: "comprehension_experiences" }]);
  });
});

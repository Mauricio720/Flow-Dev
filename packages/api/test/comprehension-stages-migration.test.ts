import { afterEach, describe, expect, it } from "vitest";
import { applyMigration } from "./database";
import { closeTaskFixture, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

type Client = Awaited<ReturnType<typeof taskFixture>>["client"];

async function seed(client: Client, projectId: string, userId: string, version: number) {
  const [experience] = await client`insert into comprehension_experiences(project_id, profile, source_hash, contract_version, source_files, content, agent, model, effort, generated_at) values (${projectId}, 'skill', ${String(version).repeat(64)}, ${version}, '[]', ${JSON.stringify({ version, units: [] })}::jsonb, 'claude', 'sonnet', 'low', now()) returning id`;
  await client`insert into comprehension_requests(experience_id, source_type, source_ref, kind, host_id, requested_by) values (${experience!.id}, 'project-guide', 'ref', 'text', 'machine', ${userId})`;
  await client`insert into comprehension_images(experience_id, illustration_key, alt_text, size_bytes, sha256, content) values (${experience!.id}, 'diagram', 'A diagram', 1, ${"c".repeat(64)}, ${new Uint8Array([1])})`;
  return experience!.id as string;
}

const rows = async (client: Client) => ({
  experiences: await client`select id, contract_version, content from comprehension_experiences order by contract_version`,
  requests: await client`select id, experience_id, state, host_id from comprehension_requests order by id`,
  images: await client`select id, experience_id, illustration_key, sha256 from comprehension_images order by id`,
});

const columns = async (client: Client) => (await client`select table_name || '.' || column_name as name from information_schema.columns where table_schema = current_schema() and ((table_name = 'comprehension_requests' and column_name in ('stage', 'knowledge')) or (table_name = 'comprehension_images' and column_name = 'identity')) order by name`).map((row) => row.name);

describe("0077 comprehension stages migration", () => {
  it("MC V-12e keeps version 1 rows, leaves new columns empty and refuses an unknown stage", async () => {
    const setup = await taskFixture();
    await applyMigration(setup.client, "0077_comprehension_stages_rollback");
    await seed(setup.client, setup.project.id, setup.ownerId, 1);
    const before = await rows(setup.client);
    await applyMigration(setup.client, "0077_comprehension_stages");
    expect(await rows(setup.client)).toEqual(before);
    expect(await setup.client`select stage, knowledge from comprehension_requests`).toEqual([{ stage: null, knowledge: null }]);
    expect(await setup.client`select identity from comprehension_images`).toEqual([{ identity: null }]);
    for (const stage of ["reading", "composing"]) await expect(setup.client`update comprehension_requests set stage = ${stage}`).resolves.toBeDefined();
    await expect(setup.client`update comprehension_requests set stage = 'drawing'`).rejects.toThrow(/comprehension_requests_stage_check/);
  });

  it("MC V-12f drops only the three columns on rollback and applies again", async () => {
    const setup = await taskFixture();
    await seed(setup.client, setup.project.id, setup.ownerId, 2);
    await setup.client`insert into comprehension_experiences(project_id, profile, source_hash, contract_version, source_files, content, agent, model, effort, generated_at) values (${setup.project.id}, 'rule', ${"d".repeat(64)}, 2, '[]', ${JSON.stringify({ version: 2, units: [], plan: null, sections: [] })}::jsonb, 'claude', 'sonnet', 'low', now())`;
    await setup.client`update comprehension_requests set stage = 'composing', knowledge = ${JSON.stringify({ contractVersion: 2 })}::jsonb`;
    await applyMigration(setup.client, "0077_comprehension_stages_rollback");
    expect(await columns(setup.client)).toEqual([]);
    expect(await setup.client`select count(*)::int as total from comprehension_experiences`).toEqual([{ total: 2 }]);
    await applyMigration(setup.client, "0077_comprehension_stages");
    expect(await columns(setup.client)).toEqual(["comprehension_images.identity", "comprehension_requests.knowledge", "comprehension_requests.stage"]);
  });
});

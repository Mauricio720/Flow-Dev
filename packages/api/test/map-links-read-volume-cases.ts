import { afterEach, describe, expect, it } from "vitest";
import { mapLinksFixture } from "./map-links-support";

const LINKS = 1000;
const FIRST_PAGE_BUDGET_MS = 300;
let world: Awaited<ReturnType<typeof mapLinksFixture>> | undefined;
afterEach(async () => { await world?.close(); world = undefined; });

async function seedLinkedIssues(current: NonNullable<typeof world>) {
  const { client, project, mapId, ownerId, entities } = current;
  await client`insert into tasks(project_id,author_user_id,origin,status,repository_id,repository_node_id,title) select ${project.id},null,'external','imported','202','R_202','Issue ' || n from generate_series(1,${LINKS}::int) n`;
  await client`insert into task_issue_sources(task_id,project_id,repository_id,repository_node_id,issue_node_id,issue_number,issue_url,origin) select id,project_id,'202','R_202','I_' || id,row_number() over (order by id),'https://github.com/acme/cart/issues/1','external' from tasks where origin = 'external'`;
  await client`insert into task_issue_snapshots(source_id,task_id,revision,title,body_markdown,github_updated_at,content_hash,verified_at,origin) select id,task_id,1,'Issue','',now(),'hash',now(),'external' from task_issue_sources`;
  await client`update task_issue_sources s set current_snapshot_id = n.id from task_issue_snapshots n where n.source_id = s.id`;
  await client`insert into task_map_links(task_id,map_id,entity_id,operation,intent,base_revision,created_by_user_id,updated_by_user_id,created_at) select task_id,${mapId},${entities[0]!.id},'change','Vinculada',6,${ownerId},${ownerId},now() - make_interval(secs => issue_number) from task_issue_sources`;
  await client`analyze`;
}

describe("map link reads at volume", () => {
  it("V-09g returns the first page of 1,000 linked issues within 300 ms on the server", async () => {
    world = await mapLinksFixture();
    await seedLinkedIssues(world);
    const startedAt = performance.now();
    const page = await world.service.byItem({ projectId: world.project.id, kind: "entity", itemId: world.entities[0]!.id, limit: 20 });
    const elapsed = performance.now() - startedAt;
    expect(page.items.map((item) => item.issueNumber)).toEqual(Array.from({ length: 20 }, (_, index) => index + 1));
    expect(page.nextCursor).toEqual(expect.any(String));
    expect(await world.client`select count(*)::int as total from task_map_links`).toEqual([{ total: LINKS }]);
    expect(elapsed).toBeLessThan(FIRST_PAGE_BUDGET_MS);
  });
});

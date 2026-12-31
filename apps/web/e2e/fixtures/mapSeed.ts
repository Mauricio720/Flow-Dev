import type { Sql } from "postgres";

type SeededEntity = { mapId: string; type: "frontend" | "backend"; name: string; x: number; y: number; parentId?: string };

export const SHOP_LAYOUT = { loja: { x: 0, y: 0 }, backend: { x: 400, y: 0 }, pedidos: { x: 0, y: 0 } };

export class MapSeed {
  constructor(private readonly sql: Sql) {}

  async shop(projectId: string) {
    const [map] = await this.sql`insert into project_maps (project_id) values (${projectId}) returning id`;
    const mapId = map.id as string;
    const lojaId = await this.entity({ mapId, type: "frontend", name: "Loja", ...SHOP_LAYOUT.loja });
    const backendId = await this.entity({ mapId, type: "backend", name: "Backend", ...SHOP_LAYOUT.backend });
    const pedidosId = await this.entity({ mapId, type: "backend", name: "Pedidos", parentId: backendId, ...SHOP_LAYOUT.pedidos });
    await this.sql`insert into map_connections (map_id, source_id, target_id, type) values (${mapId}, ${lojaId}, ${pedidosId}, 'calls')`;
    return { backendId };
  }

  private async entity({ mapId, type, name, x, y, parentId }: SeededEntity) {
    const [row] = await this.sql`insert into map_entities (map_id, parent_id, type, name) values (${mapId}, ${parentId ?? null}, ${type}, ${name}) returning id`;
    await this.sql`insert into map_positions (view, entity_id, x, y) values ('system_design', ${row.id}, ${x}, ${y})`;
    return row.id as string;
  }
}

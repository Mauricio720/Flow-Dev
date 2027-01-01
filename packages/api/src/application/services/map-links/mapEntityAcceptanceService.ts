import type { MapEntityAcceptanceDao, MapEntityAcceptanceInput } from "../../database/dao/mapEntityAcceptanceDao";

export class MapEntityAcceptanceService {
  constructor(private readonly dao: MapEntityAcceptanceDao) {}

  accept(input: MapEntityAcceptanceInput) { return this.dao.accept(input); }
}

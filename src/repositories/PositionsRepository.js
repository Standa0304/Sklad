
// src/repositories/PositionsRepository.js
import { adapter } from "./RepositoryAdapter.js";
export default {
  getAll(opts) { return adapter.positions.getAll(opts); },
  create(data) { return adapter.positions.create(data); },
  setOccupied(id, occ) { return adapter.positions.setOccupied(id, occ); },
};

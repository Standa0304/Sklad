
// src/repositories/ReservationsRepository.js
import { adapter } from "./RepositoryAdapter.js";
export default {
  create(data) { return adapter.reservations.create(data); },
  getById(id) { return adapter.reservations.getById(id); },
  list(filter) { return adapter.reservations.list(filter); },
  setStatus(id, status) { return adapter.reservations.setStatus(id, status); },
};

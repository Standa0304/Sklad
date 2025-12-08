
// src/repositories/CategoriesRepository.js
import { adapter } from "./RepositoryAdapter.js";
export default {
  getAll() { return adapter.categories.getAll(); },
  create(data) { return adapter.categories.create(data); },
};

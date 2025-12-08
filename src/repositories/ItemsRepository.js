import { adapter } from "./RepositoryAdapter.js";

export default {
  getAll()            { return adapter.items.getAll(); },
  getById(id)         { return adapter.items.getById(id); },
  create(data)        { return adapter.items.create(data); },
  update(id, patch)   { return adapter.items.update(id, patch); },
  delete(id)          { return adapter.items.delete(id); },
  search(mode, query) { return adapter.items.search(mode, query); },
};

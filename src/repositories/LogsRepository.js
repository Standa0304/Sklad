
// src/repositories/LogsRepository.js
import { adapter } from "./RepositoryAdapter.js";
export default {
  write(data) { return adapter.logs.write(data); },
  list(opts) { return adapter.logs.list(opts); },
};

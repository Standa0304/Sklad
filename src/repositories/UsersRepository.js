import { adapter } from "./RepositoryAdapter.js";
export default {
  findByUsername(username) { return adapter.users.findByUsername(username); },
};
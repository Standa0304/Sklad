
// src/patterns/LoggerSingleton.js
import { adapter } from "../repositories/RepositoryAdapter.js";

class LoggerSingleton {
  async log(action, payload = {}) {
    // payload může obsahovat: description, user_id, item_code...
    try {
      await adapter.logs.write({
        action,
        description: payload.description ?? null,
        user_id: payload.user_id ?? null,
        item_code: payload.item_code ?? null,
      });
    } catch (e) {
      // Fallback: pokud by selhala DB, alespoň vypsat do konzole
      console.error("Logger DB write failed:", e);
    }
  }

  async list({ limit = 100 } = {}) {
    return adapter.logs.list({ limit });
  }
}

export default new LoggerSingleton();

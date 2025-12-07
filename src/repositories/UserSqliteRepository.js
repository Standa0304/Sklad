
// src/repositories/UsersSqliteRepository.js
import { db } from "./db/connection.js";

export default {
  async getAll() {
    return await db.all("SELECT id, username, role, fullName FROM users ORDER BY username");
  },

  async findByUsername(username) {
    return await db.get("SELECT * FROM users WHERE LOWER(username) = LOWER(?)", [username]);
  },

  async create({ id, username, password, role, fullName }) {
    const newId = id ?? String(Date.now());
    await db.run(
      "INSERT INTO users (id, username, password, role, fullName) VALUES (?, ?, ?, ?, ?)",
      [newId, username, password, role, fullName]
    );
    return await db.get("SELECT id, username, role, fullName FROM users WHERE id = ?", [newId]);
  }
};

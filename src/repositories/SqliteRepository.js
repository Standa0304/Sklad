
// src/repositories/SqliteRepository.js
// (ukázkový minimalistický skeleton – přepiš dle své implementace)
import { db } from "./db/connection.js"; // např. tvůj singleton

class SqliteRepository {
  async getAll() {
    const rows = await db.all("SELECT * FROM items ORDER BY id");
    return rows;
  }
  async getById(id) {
    const row = await db.get("SELECT * FROM items WHERE id = ?", [id]);
    return row || null;
  }
  async create(data) {
    // příklad: vygeneruj id a vlož
    const id = Date.now().toString();
    await db.run(
      "INSERT INTO items (id, code, name, quantity, reserved, location) VALUES (?, ?, ?, ?, ?, ?)",
      [id, data.code, data.name, data.quantity ?? 0, data.reserved ?? 0, data.location ?? ""]
    );
    return this.getById(id);
  }
  async update(id, updates) {
    // pro jednoduchost: načti → slouč → ulož
    const current = await this.getById(id);
    if (!current) return null;
    const next = {
      ...current,
      ...updates,
      quantity: Number(updates?.quantity ?? current.quantity),
      reserved: Number(updates?.reserved ?? current.reserved),
    };
    await db.run(
      "UPDATE items SET code=?, name=?, quantity=?, reserved=?, location=? WHERE id=?",
      [next.code, next.name, next.quantity, next.reserved, next.location, id]
    );
    return this.getById(id);
  }
  async delete(id) {
    const res = await db.run("DELETE FROM items WHERE id = ?", [id]);
    return res.changes > 0;
  }
}

export default new SqliteRepository();

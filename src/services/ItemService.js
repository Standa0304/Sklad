
// src/services/ItemService.js
import logger from "../patterns/LoggerSingleton.js";
import selectedRepo from "../repositories/index.js";
import { SearchContext } from "./SearchStrategy/SearchContext.js";

class ItemService {
  constructor(repo = selectedRepo) {
    this.repo = repo; // jediný zdroj pravdy pro data (JSON/SQLite podle ENV)
  }

  // ---- SERVER SEARCH: Strategy verze ----
  async search(mode, query) {
    const all = await this.repo.getAll();
    const ctx = new SearchContext(); // přepíná konkrétní strategii podle 'mode'
    const result = ctx.run(mode, all, query);
    await logger.log("Search executed", { mode, query, hits: result.length });
    return result;
  }

  async getAllItems() {
    const items = await this.repo.getAll();
    await logger.log("Read all items", { count: items.length });
    return items;
  }

  async getItemById(id) {
    const item = await this.repo.getById(id);
    await logger.log("Read item by id", { id, found: !!item });
    return item;
  }

  async createItem(data) {
    if (!data?.name || !data?.code) {
      const msg = "Validace selhala: name a code jsou povinné";
      await logger.warn(msg, { data });
      const err = new Error(msg); err.status = 400; throw err;
    }
    if (data.quantity != null && Number(data.quantity) < 0) {
      const msg = "Validace selhala: quantity nesmí být záporné";
      await logger.warn(msg, { data });
      const err = new Error(msg); err.status = 400; throw err;
    }

    const now = new Date().toISOString();
    const created = await this.repo.create({
      ...data,
      reserved: data.reserved ?? 0,
      createdAt: now,
      updatedAt: now,
    });

    await logger.log("Item created", {
      id: created.id, code: created.code, name: created.name,
      quantity: created.quantity, location: created.location
    });
    return created;
  }

  async updateItem(id, data) {
    const before = await this.repo.getById(id);
    if (!before) {
      const msg = "Item not found for update";
      await logger.warn(msg, { id });
      return null;
    }
    if (data.quantity != null && Number(data.quantity) < 0) {
      const msg = "Validace selhala: quantity nesmí být záporné";
      await logger.warn(msg, { id, data });
      const err = new Error(msg); err.status = 400; throw err;
    }

    const payload = { ...data, updatedAt: new Date().toISOString() };
    const updated = await this.repo.update(id, payload);
    await logger.log("Item updated", { id, changes: Object.keys(data) });
    return updated;
  }

  async deleteItem(id) {
    const ok = await this.repo.delete(id);
    await logger.log("Item deleted", { id, success: ok });
    return ok;
  }

  // ---- Use-casy ----
  _badRequest(msg, ctx) { const e = new Error(msg); e.status = 400; logger.warn(msg, ctx); throw e; }
  _notFound(msg = "Not found", ctx) { const e = new Error(msg); e.status = 404; logger.warn(msg, ctx); throw e; }
  _conflict(msg, ctx) { const e = new Error(msg); e.status = 409; logger.warn(msg, ctx); throw e; }

  async reserve(id, amount) {
    if (!Number.isFinite(amount) || amount <= 0)
      this._badRequest("amount musí být kladné číslo", { id, amount });

    const item = await this.repo.getById(id);
    if (!item) this._notFound("Item not found for reserve", { id });

    const available = (item.quantity ?? 0) - (item.reserved ?? 0);
    if (amount > available)
      this._conflict("Nedostatek dostupného množství pro rezervaci", { id, amount, available });

    item.reserved = (item.reserved ?? 0) + amount;
    item.updatedAt = new Date().toISOString();
    await this.repo.update(id, item);

    await logger.log("Reserved", {
      id, amount, reserved: item.reserved,
      availableAfter: (item.quantity ?? 0) - (item.reserved ?? 0)
    });
    return item;
  }

  async commit(id, amount) {
    if (!Number.isFinite(amount) || amount <= 0)
      this._badRequest("amount musí být kladné číslo", { id, amount });

    const item = await this.repo.getById(id);
    if (!item) this._notFound("Item not found for commit", { id });

    if ((item.reserved ?? 0) < amount)
      this._conflict("Nelze vydat více, než je rezervováno", { id, amount, reserved: item.reserved });

    if ((item.quantity ?? 0) < amount)
      this._conflict("Nelze vydat více, než je na skladě", { id, amount, quantity: item.quantity });

    item.reserved -= amount;
    item.quantity -= amount;
    item.updatedAt = new Date().toISOString();

    await this.repo.update(id, item);
    await logger.log("Committed (issue)", {
      id, amount, quantity: item.quantity, reserved: item.reserved
    });
    return item;
  }

  async release(id, amount) {
    if (!Number.isFinite(amount) || amount <= 0)
      this._badRequest("amount musí být kladné číslo", { id, amount });

    const item = await this.repo.getById(id);
    if (!item) this._notFound("Item not found for release", { id });

    if ((item.reserved ?? 0) < amount)
      this._conflict("Nelze uvolnit více, než je rezervováno", { id, amount, reserved: item.reserved });

    item.reserved -= amount;
    item.updatedAt = new Date().toISOString();

    await this.repo.update(id, item);
    await logger.log("Released reservation", { id, amount, reserved: item.reserved });
    return item;
  }

  async moveOrAdjust(id, { newLocation, deltaQuantity }) {
    const item = await this.repo.getById(id);
    if (!item) this._notFound("Item not found for move/adjust", { id });

    const changed = [];

    if (typeof newLocation === "string" && newLocation.trim()) {
      item.location = newLocation.trim();
      changed.push("location");
    }
    if (deltaQuantity != null) {
      const nextQty = (item.quantity ?? 0) + Number(deltaQuantity);
      if (nextQty < 0)
        this._badRequest("Výsledné množství nesmí být záporné", { id, deltaQuantity, current: item.quantity });
      item.quantity = nextQty;
      changed.push("quantity");
    }

    item.updatedAt = new Date().toISOString();
    await this.repo.update(id, item);

    await logger.log("Moved/Adjusted", { id, changed, location: item.location, quantity: item.quantity });
    return item;
  }
}

export default new ItemService();

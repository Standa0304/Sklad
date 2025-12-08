
// src/services/ItemService.js
// Business logika pro Items: CRUD, search (Strategy), move-or-adjust (Template-like),
// validace změn pozice (musí být volná), korekce množství (nezáporná), logování přes controller.

import ItemsRepository from "../repositories/ItemsRepository.js";
import PositionsRepository from "../repositories/PositionsRepository.js";
import CategoriesRepository from "../repositories/CategoriesRepository.js";

function badRequest(msg) { const e = new Error(msg); e.status = 400; return e; }
function notFound(msg = "Not found") { const e = new Error(msg); e.status = 404; return e; }

class ItemService {
  async getAll() {
    return await ItemsRepository.getAll();
  }

  async getById(id) {
    if (!id) throw badRequest("Missing item id");
    return await ItemsRepository.getById(id);
  }

  /**
   * Server-side search (Strategy: switch podle 'mode')
   * mode: "name" | "code" | "location"
   */
  async search(mode, query) {
    const q = String(query ?? "").trim();
    if (!q) throw badRequest("Parametr 'query' je povinný");
    const m = (String(mode ?? "name").toLowerCase());
    if (!["name", "code", "location"].includes(m)) {
      throw badRequest("Parametr 'mode' musí být name|code|location");
    }
    return await ItemsRepository.search(m, q);
  }

  /**
   * Create (Receiving): očekává minimálně { name, quantity },
   * volitelně { code, description, position_id, category_id }.
   * Pokud je position_id uveden, musí být VOLNÁ → označíme obsazenou.
   */
  async create(payload = {}) {
    const name = String(payload.name ?? "").trim();
    const quantity = Number(payload.quantity ?? 0);
    if (!name) throw badRequest("name je povinné");
    if (!Number.isFinite(quantity) || quantity < 0) throw badRequest("quantity musí být nezáporné číslo");

    // Pozice (volitelně): ověř volnou pozici
    let position_id = payload.position_id ?? null;
    if (position_id) {
      const freePositions = await PositionsRepository.getAll({ onlyFree: true });
      const isFree = freePositions.some(p => p.id === position_id);
      if (!isFree) throw badRequest("Zadaná pozice není volná");
    }

    // Kategorie (volitelně): není nutné ověřovat existenci; pokud chceš, můžeš:
    let category_id = payload.category_id ?? null;
    if (category_id) {
      const cats = await CategoriesRepository.getAll();
      const exists = cats.some(c => c.id === category_id);
      if (!exists) throw badRequest("Zadaná kategorie neexistuje");
    }

    const created = await ItemsRepository.create({
      code: payload.code ?? null,
      name,
      description: payload.description ?? null,
      quantity,
      reserved: Number(payload.reserved ?? 0),
      position_id,
      category_id
    });

    // označ pozici jako obsazenou (pokud byla zadána)
    if (position_id) {
      await PositionsRepository.setOccupied(position_id, true);
    }

    return created;
  }

  /**
   * Update libovolných polí (admin-only typicky).
   * Pozor na přímou změnu pozice: pokud měníš position_id, ověř volnou, přepni obsazenost staré/nové.
   */
  async update(id, patch = {}) {
    const item = await this.getById(id);
    if (!item) throw notFound();

    // pokud chceš měnit pozici přes update: zkontroluj
    if (patch.position_id != null && patch.position_id !== item.position_id) {
      const freePositions = await PositionsRepository.getAll({ onlyFree: true });
      const isFree = freePositions.some(p => p.id === patch.position_id);
      if (!isFree) throw badRequest("Nová pozice není volná");

      // uvolni starou, obsad novou
      if (item.position_id) await PositionsRepository.setOccupied(item.position_id, false);
      await PositionsRepository.setOccupied(patch.position_id, true);
    }

    // množství musí být nezáporné
    if (patch.quantity != null) {
      const n = Number(patch.quantity);
      if (!Number.isFinite(n) || n < 0) throw badRequest("quantity musí být nezáporné číslo");
    }

    const updated = await ItemsRepository.update(id, patch);
    return updated;
  }

  async delete(id) {
    const item = await this.getById(id);
    if (!item) throw notFound();

    // při smazání uvolnit pozici
    if (item.position_id) {
      await PositionsRepository.setOccupied(item.position_id, false);
    }
    return await ItemsRepository.delete(id);
  }

  /**
   * Přesun / korekce (Template-like use-case)
   * očekává { newLocation?, deltaQuantity? }
   * POZOR: newLocation u tebe historicky znamenal STRING (např. "A-01-03"),
   * tady budeme chápat jako ID pozice (position_id).
   */
  async moveOrAdjust(id, { newLocation, deltaQuantity } = {}) {
    const item = await this.getById(id);
    if (!item) throw notFound();

    const wantsLocation = typeof newLocation === "string" && newLocation.trim().length > 0;
    const wantsQuantity = deltaQuantity !== undefined;

    let patch = {};

    // změna pozice
    if (wantsLocation) {
      const newPositionId = newLocation; // chápeme jako position_id
      if (newPositionId === item.position_id) {
        // beze změny
      } else {
        const freePositions = await PositionsRepository.getAll({ onlyFree: true });
        const isFree = freePositions.some(p => p.id === newPositionId);
        if (!isFree) throw badRequest("Nová pozice není volná");

        // uvolni starou, obsad novou
        if (item.position_id) await PositionsRepository.setOccupied(item.position_id, false);
        await PositionsRepository.setOccupied(newPositionId, true);

        patch.position_id = newPositionId;
      }
    }

    // korekce množství (delta může být + / -)
    if (wantsQuantity) {
      const d = Number(deltaQuantity);
      if (!Number.isFinite(d)) throw badRequest("deltaQuantity musí být číslo");

      const newQty = Number(item.quantity ?? 0) + d;
      if (newQty < 0) throw badRequest("Výsledné množství nesmí být záporné");
      patch.quantity = newQty;
    }

    if (Object.keys(patch).length === 0) {
      // nic se nemění → vrať stávající
      return item;
    }

    return await ItemsRepository.update(id, patch);
  }
}

export default new ItemService();

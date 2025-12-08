
// src/services/CatalogService.js
// Správa katalogu: Pozice (positions) a Kategorie (categories).

import PositionsRepository from "../repositories/PositionsRepository.js";
import CategoriesRepository from "../repositories/CategoriesRepository.js";

function badRequest(msg) { const e = new Error(msg); e.status = 400; return e; }

class CatalogService {
  // POZICE
  async getPositions({ onlyFree = false } = {}) {
    return await PositionsRepository.getAll({ onlyFree });
  }

  async createPosition({ section, rack, shelf }) {
    if (!section || !rack || !shelf) throw badRequest("section, rack, shelf jsou povinné");
    return await PositionsRepository.create({ section, rack, shelf });
  }

  async setPositionOccupied(id, occupied) {
    return await PositionsRepository.setOccupied(id, !!occupied);
  }

  // KATEGORIE
  async getCategories() {
    return await CategoriesRepository.getAll();
  }

  async createCategory({ name, description }) {
    if (!name) throw badRequest("name je povinné");
    return await CategoriesRepository.create({ name, description });
  }
}

export default new CatalogService();

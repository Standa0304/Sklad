
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const filePath = path.resolve(__dirname, "../../data/items.json");

class ItemRepository {
  async _load() {
    try {
      const content = await fs.promises.readFile(filePath, "utf8");
      return JSON.parse(content);
    } catch {
      return [];
    }
  }

  async _save(data) {
    await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
  }

  async getAll() {
    return this._load();
  }

  async getById(id) {
    const items = await this._load();
    return items.find(i => String(i.id) === String(id)) || null;
  }

  async create(data) {
    const items = await this._load();
    const newItem = {
      id: Date.now().toString(),
      ...data,
    };
    items.push(newItem);
    await this._save(items);
    return newItem;
  }

  async update(id, updates) {
    const items = await this._load();
    const index = items.findIndex(i => String(i.id) === String(id));
    if (index === -1) return null;
    items[index] = { ...items[index], ...updates };
    await this._save(items);
    return items[index];
  }

  async delete(id) {
    const items = await this._load();
    const index = items.findIndex(i => String(i.id) === String(id));
    if (index === -1) return false;
    items.splice(index, 1);
    await this._save(items);
    return true;
  }
}

export default new ItemRepository();


// src/repositories/UsersJsonRepository.js
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
const filePath   = path.resolve(__dirname, "../../data/users.json");

async function readAll() {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}
async function writeAll(list) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(list, null, 2), "utf8");
}

export default {
  async getAll() {
    return await readAll();
  },

  async findByUsername(username) {
    const all = await readAll();
    return all.find(
      (u) => (u.username || "").toLowerCase() === String(username).toLowerCase()
    ) || null;
  },

  async create(user) {
    const all = await readAll();
    const id = user.id ?? String(Date.now());
    const record = { id, ...user };
    all.push(record);
    await writeAll(all);
    return { id, username: record.username, role: record.role, fullName: record.fullName };
  }
};

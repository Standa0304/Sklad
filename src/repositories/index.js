
import jsonRepo from "./ItemRepository.js";      // tvé JSON repo (má getAll/getById/...)
import sqliteRepo from "./SqliteRepository.js";  // tvé SQLite repo (má stejné metody)

const choice = (process.env.DB || "json").toLowerCase();
const repo = choice === "sqlite" ? sqliteRepo : jsonRepo;

export default repo;

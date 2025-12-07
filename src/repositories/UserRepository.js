
// src/repositories/UsersRepository.js
import jsonRepo from "./UserJsonRepository.js";
import sqliteRepo from "./UserSqliteRepository.js";

const choice = (process.env.DB || "json").toLowerCase();
const usersRepo = choice === "sqlite" ? sqliteRepo : jsonRepo;

export default usersRepo;

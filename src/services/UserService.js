
// src/services/UserService.js
// Login (plaintext hesla dle tvého rozhodnutí), JWT, perms z UserFactory.
// Volitelně adminCreate (pokud chceš zakládat uživatele přes API).

import jwt from "jsonwebtoken";
import UsersRepository from "../repositories/UsersRepository.js";
import { UserFactory } from "../patterns/users/UserFactory.js";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-me";
const JWT_EXPIRES = "2h";

function badRequest(msg) { const e = new Error(msg); e.status = 400; return e; }
function unauthorized(msg) { const e = new Error(msg); e.status = 401; return e; }

class UserService {
  async login(username, password) {
    if (!username || !password) throw badRequest("username a password jsou povinné");
    const dbUser = await UsersRepository.findByUsername(username);
    if (!dbUser || dbUser.password !== password) throw unauthorized("Neplatné přihlašovací údaje");

    const domainUser = UserFactory.create(dbUser.role, dbUser);
    const perms = {
      search: domainUser.canSearch(),
      reserve: domainUser.canReserve(),
      commit: domainUser.canCommit(),
      release: domainUser.canRelease(),
      editQuantity: domainUser.canEditQuantity(),
      editName: domainUser.canEditName(),
      editLocation: domainUser.canEditLocation(),
      createItem: domainUser.canCreateItem(),
      deleteItem: domainUser.canDeleteItem(),
    };

    const token = jwt.sign(
      { sub: dbUser.id, username: dbUser.username, role: dbUser.role, perms },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );

    return {
      token,
      user: { id: dbUser.id, username: dbUser.username, fullName: dbUser.fullName, role: dbUser.role },
      perms
    };
  }

  /**
   * Volitelné: založení uživatele (admin-only).
   * POZOR: vyžaduje UsersRepository.create() v adapteru.
   */
  async adminCreate({ id, username, password, role, fullName }) {
    if (!username || !password || !role) throw badRequest("username, password, role jsou povinné");

    // Toto bude fungovat pouze pokud přidáš UsersRepository.create (viz poznámka níže).
    if (!UsersRepository.create) {
      const e = new Error("UsersRepository.create není implementováno (adapter to zatím nepodporuje)");
      e.status = 501; // Not Implemented
      throw e;
    }

    const exists = await UsersRepository.findByUsername(username);
    if (exists) throw badRequest("Uživatel již existuje");

    const created = await UsersRepository.create({ id, username, password, role, fullName });
    return created;
  }
}

export default new UserService();

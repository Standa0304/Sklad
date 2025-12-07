
// src/services/AuthService.js
import jwt from "jsonwebtoken";
import usersRepo from "../repositories/UserRepository.js";
import { UserFactory } from "../patterns/users/UserFactory.js";

const JWT_SECRET  = process.env.JWT_SECRET || "dev-secret-change-me";
const JWT_EXPIRES = "2h";

class AuthService {
  async login(username, password) {
    if (!username || !password) {
      const e = new Error("username a password jsou povinné"); e.status = 400; throw e;
    }
    const dbUser = await usersRepo.findByUsername(username);
    if (!dbUser || dbUser.password !== password) {
      const e = new Error("Neplatné přihlašovací údaje"); e.status = 401; throw e;
    }

    const domainUser = UserFactory.create(dbUser.role, dbUser);
    const perms = {
      search:        domainUser.canSearch(),
      reserve:       domainUser.canReserve(),
      commit:        domainUser.canCommit(),
      release:       domainUser.canRelease(),
      editQuantity:  domainUser.canEditQuantity(),
      editName:      domainUser.canEditName(),
      editLocation:  domainUser.canEditLocation(),
      createItem:    domainUser.canCreateItem(),
      deleteItem:    domainUser.canDeleteItem(),
    };

    const token = jwt.sign(
      { sub: dbUser.id, username: dbUser.username, role: dbUser.role, perms },
      JWT_SECRET, { expiresIn: JWT_EXPIRES }
    );

    return { token, user: { id: dbUser.id, username: dbUser.username, fullName: dbUser.fullName, role: dbUser.role }, perms };
  }
}

export default new AuthService();

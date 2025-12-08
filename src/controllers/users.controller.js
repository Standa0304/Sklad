
import userService from "../services/UserService.js";
import logger from "../patterns/LoggerSingleton.js";

export async function login(req, res, next) {
  try {
    const { username, password } = req.body ?? {};
    const data = await userService.login(username, password);
    await logger.log("api:login", { username, role: data?.user?.role });
    res.json(data); // { token, user, perms }
  } catch (e) { next(e); }
}

export async function me(req, res, next) {
  try {
    // payload z JWT je v req.user
    res.json({ user: req.user });
  } catch (e) { next(e); }
}

export async function adminCreate(req, res, next) {
  try {
    // volitelné: vytvoření uživatele přes repo (pokud endpoint používáš)
    // očekává { username, password, role, fullName }
    const created = await userService.adminCreate(req.body);
    res.status(201).json(created);
  } catch (e) { next(e); }
}

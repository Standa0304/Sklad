
import { Router } from "express";
import authService from "../services/UserService.js";
import { requireAuth } from "../middlewares/auth.js";
import logger from "../patterns/LoggerSingleton.js";

const router = Router();

// POST /api/users/login
router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    const data = await authService.login(username, password);
    await logger.log("api:login", { username, role: data.user.role });
    res.json(data); // { token, user, perms }
  } catch (e) { next(e); }
});

// GET /api/users/me
router.get("/me", requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

export default router;

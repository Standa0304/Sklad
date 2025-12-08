
import { Router } from "express";
import { requireAuth, requirePerm } from "../middlewares/auth.js";
import { login, me, adminCreate } from "../controllers/users.controller.js";

const router = Router();

router.post("/login", login);
router.get("/me", requireAuth, me);

// volitelné – admin-only vytvoření uživatele
router.post("/create", requireAuth, requirePerm("deleteItem"), adminCreate);

export default router;

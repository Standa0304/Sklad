
import { Router } from "express";
import { requireAuth, requirePerm } from "../middlewares/auth.js";
import { list } from "../controllers/logs.controller.js";

const router = Router();

router.get("/", requireAuth, requirePerm("deleteItem"), list);

export default router;

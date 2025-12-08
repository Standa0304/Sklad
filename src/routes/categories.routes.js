
import { Router } from "express";
import { requireAuth, requirePerm } from "../middlewares/auth.js";
import { list, create } from "../controllers/categories.controller.js";

const router = Router();

router.get("/", list);
router.post("/", requireAuth, requirePerm("deleteItem"), create);

export default router;

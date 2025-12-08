
import { Router } from "express";
import { requireAuth, requirePerm } from "../middlewares/auth.js";
import { create, list, detail, commit, cancel } from "../controllers/reservations.controller.js";

const router = Router();

router.post("/", requireAuth, requirePerm("reserve"), create);
router.get("/", requireAuth, list);
router.get("/:id", requireAuth, detail);
router.post("/:id/commit", requireAuth, requirePerm("commit"), commit);
router.post("/:id/cancel", requireAuth, cancel);

export default router;

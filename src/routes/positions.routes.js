
import { Router } from "express";
import { requireAuth, requirePerm } from "../middlewares/auth.js";
import { list, create, setOccupied } from "../controllers/positions.controller.js";

const router = Router();

router.get("/", list);
router.post("/", requireAuth, requirePerm("deleteItem"), create);
router.post("/:id/occupy", requireAuth, requirePerm("editLocation"), setOccupied);

export default router;


import { Router } from "express";
import { requireAuth, requirePerm } from "../middlewares/auth.js";
import { list, search, getDetail, create, update, remove, moveOrAdjust } from "../controllers/items.controller.js";

const router = Router();
router.get("/", list);                    // vrací celé položky
router.get("/search", search);
router.get("/:id", getDetail);
router.post("/", requireAuth, requirePerm("createItem"), create);
router.put("/:id", requireAuth, requirePerm("deleteItem"), update);
router.delete("/:id", requireAuth, requirePerm("deleteItem"), remove);
router.post("/:id/move-or-adjust", requireAuth, moveOrAdjust);

export default router;

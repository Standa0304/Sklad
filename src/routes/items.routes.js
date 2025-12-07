
import { Router } from "express";
import itemService from "../services/ItemService.js";
import logger from "../patterns/LoggerSingleton.js";
import { EditName } from "../patterns/EditName.js";
import { EditQuantity } from "../patterns/EditQuantity.js";
import { EditLocation } from "../patterns/EditLocation.js";
import { requireAuth, requirePerm } from "../middlewares/auth.js";

const router = Router();

/**
 * GET /api/items
 * Vrátí seznam položek (veřejné)
 */
router.get("/", async (req, res, next) => {
  try {
    const items = await itemService.getAllItems();
    await logger.log("api:list-items", { count: items.length });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/items/search?mode=name|code|location&query=...
 * Server-side vyhledávání (Strategy v service vrstvě) – veřejné
 */
router.get("/search", async (req, res, next) => {
  try {
    const { mode, query } = req.query;
    if (!query || String(query).trim() === "") {
      return res.status(400).json({ message: "Parametr 'query' je povinný" });
    }
    const result = await itemService.search(mode, String(query));
    await logger.log("api:search", { mode: String(mode || "name"), query: String(query), hits: result.length });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * Template Method – editace názvu
 * POST /api/items/:id/edit/name  { newName }
 * Oprávnění: editName
 */
router.post("/:id/edit/name", requireAuth, requirePerm("editName"), async (req, res, next) => {
  try {
    const editor = new EditName(itemService.repo, logger);
    const updated = await editor.run(req.params.id, { newName: req.body?.newName });
    await logger.log("api:edit-name", { id: req.params.id, newName: req.body?.newName });
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

/**
 * Template Method – editace množství
 * POST /api/items/:id/edit/quantity  { newQuantity }
 * Oprávnění: editQuantity
 */
router.post("/:id/edit/quantity", requireAuth, requirePerm("editQuantity"), async (req, res, next) => {
  try {
    const editor = new EditQuantity(itemService.repo, logger);
    const updated = await editor.run(req.params.id, { newQuantity: req.body?.newQuantity });
    await logger.log("api:edit-quantity", { id: req.params.id, newQuantity: req.body?.newQuantity });
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

/**
 * Template Method – editace pozice
 * POST /api/items/:id/edit/location  { newLocation }
 * Oprávnění: editLocation
 */
router.post("/:id/edit/location", requireAuth, requirePerm("editLocation"), async (req, res, next) => {
  try {
    const editor = new EditLocation(itemService.repo, logger);
    const updated = await editor.run(req.params.id, { newLocation: req.body?.newLocation });
    await logger.log("api:edit-location", { id: req.params.id, newLocation: req.body?.newLocation });
    res.json(updated);
  } catch (e) { next(e); }
});

/**
 * GET /api/items/:id
 * Detail položky (veřejné)
 */
router.get("/:id", async (req, res, next) => {
  try {
    const item = await itemService.getItemById(req.params.id);
    if (!item) return res.status(404).json({ error: "Not found" });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/items
 * Vytvoření nové položky (příjem)
 * Oprávnění: createItem (zásobovač/admin)
 */
router.post("/", requireAuth, requirePerm("createItem"), async (req, res, next) => {
  try {
    const newItem = await itemService.createItem(req.body);
    await logger.log("api:create-item", {
      id: newItem.id, code: newItem.code, name: newItem.name,
      quantity: newItem.quantity, location: newItem.location
    });
    res.status(201).json(newItem);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/items/:id
 * Aktualizace položky (obecná) – volitelné, necháme pouze pro admina
 * Oprávnění: deleteItem (použijeme admin flag; můžeš si udělat requireRole('admin'))
 */
router.put("/:id", requireAuth, requirePerm("deleteItem"), async (req, res, next) => {
  try {
    const updated = await itemService.updateItem(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    await logger.log("api:update-item", { id: req.params.id, changed: Object.keys(req.body || {}) });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/items/:id
 * Smazání položky – jen admin
 * Oprávnění: deleteItem
 */
router.delete("/:id", requireAuth, requirePerm("deleteItem"), async (req, res, next) => {
  try {
    const deleted = await itemService.deleteItem(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    await logger.log("api:delete-item", { id: req.params.id, success: true });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/items/:id/reserve  { amount }
 * Rezervace množství
 * Oprávnění: reserve (zákazník/skladník/admin)
 */
router.post("/:id/reserve", requireAuth, requirePerm("reserve"), async (req, res, next) => {
  try {
    const amountNum = Number(req.body?.amount);
    if (!Number.isFinite(amountNum)) return res.status(400).json({ message: "amount musí být číslo" });

    const item = await itemService.reserve(req.params.id, amountNum);
    await logger.log("api:reserve", { id: req.params.id, amount: amountNum });
    res.json(item);
  } catch (e) { next(e); }
});

/**
 * POST /api/items/:id/commit  { amount }
 * Potvrzení výdeje (odečte reserved i quantity)
 * Oprávnění: commit (skladník/admin)
 */
router.post("/:id/commit", requireAuth, requirePerm("commit"), async (req, res, next) => {
  try {
    const amountNum = Number(req.body?.amount);
    if (!Number.isFinite(amountNum)) return res.status(400).json({ message: "amount musí být číslo" });

    const item = await itemService.commit(req.params.id, amountNum);
    await logger.log("api:commit", { id: req.params.id, amount: amountNum });
    res.json(item);
  } catch (e) { next(e); }
});

/**
 * POST /api/items/:id/release  { amount }
 * Uvolnění rezervace (sníží reserved, quantity beze změny)
 * Oprávnění: release (skladník/admin)
 */
router.post("/:id/release", requireAuth, requirePerm("release"), async (req, res, next) => {
  try {
    const amountNum = Number(req.body?.amount);
    if (!Number.isFinite(amountNum)) return res.status(400).json({ message: "amount musí být číslo" });

    const item = await itemService.release(req.params.id, amountNum);
    await logger.log("api:release", { id: req.params.id, amount: amountNum });
    res.json(item);
  } catch (e) { next(e); }
});

/**
 * POST /api/items/:id/move-or-adjust  { newLocation?, deltaQuantity? }
 * Přesun pozice / korekce množství
 * Oprávnění: editLocation pro posun, editQuantity pro korekci; obojí vyžaduje obě.
 */
router.post("/:id/move-or-adjust", requireAuth, async (req, res, next) => {
  try {
    const id = req.params.id;
    const newLocation = req.body?.newLocation;
    const dq = req.body?.deltaQuantity;
    const delta = dq === "" || dq == null ? undefined : Number(dq);

    // validace čísla
    if (delta !== undefined && !Number.isFinite(delta)) {
      return res.status(400).json({ message: "deltaQuantity musí být číslo" });
    }

    // autorizace podle toho, co se mění
    const wantsLocation = typeof newLocation === "string" && newLocation.trim();
    const wantsQuantity = delta !== undefined;

    if (wantsLocation && !req.user?.perms?.editLocation) {
      return res.status(403).json({ message: "Nedostatečná oprávnění: editLocation" });
    }
    if (wantsQuantity && !req.user?.perms?.editQuantity) {
      return res.status(403).json({ message: "Nedostatečná oprávnění: editQuantity" });
    }

    const item = await itemService.moveOrAdjust(id, { newLocation, deltaQuantity: delta });
    await logger.log("api:move-or-adjust", { id, newLocation, deltaQuantity: delta });
    res.json(item);
  } catch (e) { next(e); }
});

export default router;

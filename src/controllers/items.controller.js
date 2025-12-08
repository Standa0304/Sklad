
import itemService from "../services/ItemService.js";
import logger from "../patterns/LoggerSingleton.js";

export async function list(req, res, next) {
  try {
    const items = await itemService.getAll();
    await logger.log("api:list-items", { count: items.length });
    res.json(items);
  } catch (e) { next(e); }
}

export async function search(req, res, next) {
  try {
    const { mode, query } = req.query ?? {};
    if (!query || !String(query).trim()) {
      return res.status(400).json({ message: "Parametr 'query' je povinný" });
    }
    const result = await itemService.search(mode, String(query));
    res.json(result);
  } catch (e) { next(e); }
}

export async function getDetail(req, res, next) {
  try {
    const it = await itemService.getById(req.params.id);
    if (!it) return res.status(404).json({ message: "Not found" });
    res.json(it);
  } catch (e) { next(e); }
}

export async function create(req, res, next) {
  try {
    const created = await itemService.create(req.body);
    await logger.log("api:create-item", { id: created.id, code: created.code });
    res.status(201).json(created);
  } catch (e) { next(e); }
}

export async function update(req, res, next) {
  try {
    const updated = await itemService.update(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: "Not found" });
    await logger.log("api:update-item", { id: req.params.id, changed: Object.keys(req.body ?? {}) });
    res.json(updated);
  } catch (e) { next(e); }
}

export async function remove(req, res, next) {
  try {
    const ok = await itemService.delete(req.params.id);
    if (!ok?.success) return res.status(404).json({ message: "Not found" });
    await logger.log("api:delete-item", { id: req.params.id, success: true });
    res.json({ success: true });
  } catch (e) { next(e); }
}

export async function moveOrAdjust(req, res, next) {
  try {
    const id = req.params.id;
    const { newLocation, deltaQuantity } = req.body ?? {};
    const updated = await itemService.moveOrAdjust(id, { newLocation, deltaQuantity });
    await logger.log("api:move-or-adjust", { id, newLocation, deltaQuantity });
    res.json(updated);
  } catch (e) { next(e); }
}

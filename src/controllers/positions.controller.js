
import catalogService from "../services/CatalogService.js";

export async function list(req, res, next) {
  try {
    const onlyFree = String(req.query.onlyFree ?? "").trim() !== "" && req.query.onlyFree !== "0";
    res.json(await catalogService.getPositions({ onlyFree }));
  } catch (e) { next(e); }
}

export async function create(req, res, next) {
  try {
    const { section, rack, shelf } = req.body ?? {};
    if (!section || !rack || !shelf) return res.status(400).json({ message: "section, rack, shelf jsou povinné" });
    const created = await catalogService.createPosition({ section, rack, shelf });
    res.status(201).json(created);
  } catch (e) { next(e); }
}

export async function setOccupied(req, res, next) {
  try {
    const updated = await catalogService.setPositionOccupied(req.params.id, !!req.body?.occupied);
    if (!updated) return res.status(404).json({ message: "Pozice nenalezena" });
    res.json(updated);
  } catch (e) { next(e); }
}

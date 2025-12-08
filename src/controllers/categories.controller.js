
import catalogService from "../services/CatalogService.js";

export async function list(req, res, next) {
  try { res.json(await catalogService.getCategories()); }
  catch (e) { next(e); }
}

export async function create(req, res, next) {
  try {
    const { name, description } = req.body ?? {};
    if (!name) return res.status(400).json({ message: "name je povinné" });
    const created = await catalogService.createCategory({ name, description });
    res.status(201).json(created);
  } catch (e) { next(e); }
}

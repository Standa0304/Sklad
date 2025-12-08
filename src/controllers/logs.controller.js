
import loggingService from "../services/LoggingService.js";

export async function list(req, res, next) {
  try {
    const limit = Number(req.query.limit ?? 100);
    res.json(await loggingService.list({ limit: Number.isFinite(limit) ? limit : 100 }));
  } catch (e) { next(e); }
}

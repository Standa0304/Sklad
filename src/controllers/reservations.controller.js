
import reservationService from "../services/ReservationService.js";
import logger from "../patterns/LoggerSingleton.js";

export async function create(req, res, next) {
  try {
    const { item_id, quantity } = req.body ?? {};
    const result = await reservationService.create({
      item_id, user_id: req.user?.sub, quantity
    });
    await logger.log("reserve:create", { item_id, quantity, user_id: req.user?.sub });
    res.status(201).json(result);
  } catch (e) { next(e); }
}

export async function list(req, res, next) {
  try {
    const { item_id, user_id, status } = req.query ?? {};
    res.json(await reservationService.list({ item_id, user_id, status }));
  } catch (e) { next(e); }
}

export async function detail(req, res, next) {
  try {
    const r = await reservationService.getById(req.params.id);
    if (!r) return res.status(404).json({ message: "Rezervace nenalezena" });
    res.json(r);
  } catch (e) { next(e); }
}

export async function commit(req, res, next) {
  try {
    const committed = await reservationService.commit(req.params.id, { user_id: req.user?.sub });
    await logger.log("reserve:commit", { reservation_id: req.params.id, user_id: req.user?.sub });
    res.json(committed);
  } catch (e) { next(e); }
}

export async function cancel(req, res, next) {
  try {
    const cancelled = await reservationService.cancel(req.params.id, { user_id: req.user?.sub });
    await logger.log("reserve:cancel", { reservation_id: req.params.id, user_id: req.user?.sub });
    res.json(cancelled);
  } catch (e) { next(e); }
}

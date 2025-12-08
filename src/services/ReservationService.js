
// src/services/ReservationService.js
// Plnohodnotné rezervace: create, list, getById, commit, cancel.
// Udržuje konzistenci s items.quantity a items.reserved.

import ReservationsRepository from "../repositories/ReservationsRepository.js";
import ItemsRepository from "../repositories/ItemsRepository.js";

function badRequest(msg) { const e = new Error(msg); e.status = 400; return e; }
function notFound(msg = "Not found") { const e = new Error(msg); e.status = 404; return e; }

class ReservationService {
  async create({ item_id, user_id, quantity }) {
    const qty = Number(quantity);
    if (!item_id) throw badRequest("item_id je povinné");
    if (!Number.isFinite(qty) || qty <= 0) throw badRequest("quantity musí být kladné číslo");

    const item = await ItemsRepository.getById(item_id);
    if (!item) throw notFound("Položka nenalezena");

    const available = Number(item.quantity ?? 0) - Number(item.reserved ?? 0);
    if (available < qty) throw badRequest("Nedostatečná dostupnost");

    const created = await ReservationsRepository.create({ item_id, user_id, quantity: qty });

    // agregát reserved++
    await ItemsRepository.update(item_id, { reserved: Number(item.reserved ?? 0) + qty });

    return created;
  }

  async list(filter = {}) {
    return await ReservationsRepository.list(filter);
  }

  async getById(id) {
    return await ReservationsRepository.getById(id);
  }

  async commit(reservation_id, { user_id } = {}) {
    const r = await ReservationsRepository.getById(reservation_id);
    if (!r) throw notFound("Rezervace nenalezena");
    if (r.status !== "reserved") throw badRequest("Rezervaci nelze potvrdit, není ve stavu 'reserved'");

    const item = await ItemsRepository.getById(r.item_id);
    if (!item) throw notFound("Položka nenalezena");

    const qty = Number(r.quantity);
    const newQty = Number(item.quantity ?? 0) - qty;
    const newRes = Number(item.reserved ?? 0) - qty;

    if (newQty < 0 || newRes < 0) throw badRequest("Nekonzistence množství/rezervací");

    await ItemsRepository.update(r.item_id, { quantity: newQty, reserved: newRes });
    const committed = await ReservationsRepository.setStatus(r.id, "committed");
    return committed;
  }

  async cancel(reservation_id, { user_id } = {}) {
    const r = await ReservationsRepository.getById(reservation_id);
    if (!r) throw notFound("Rezervace nenalezena");
    if (r.status !== "reserved") throw badRequest("Rezervaci nelze zrušit, není ve stavu 'reserved'");

    const item = await ItemsRepository.getById(r.item_id);
    if (!item) throw notFound("Položka nenalezena");

    const qty = Number(r.quantity);
    const newRes = Number(item.reserved ?? 0) - qty;
    if (newRes < 0) throw badRequest("Nekonzistence rezervací");

    await ItemsRepository.update(r.item_id, { reserved: newRes });
    const cancelled = await ReservationsRepository.setStatus(r.id, "cancelled");
    return cancelled;
  }
}

export default new ReservationService();

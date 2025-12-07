
// src/patterns/EditQuantity.js
import { TemplateEditBase } from "./TemplateEditBase.js";

export class EditQuantity extends TemplateEditBase {
  validateInput(payload) {
    const n = Number(payload?.newQuantity);
    if (!Number.isFinite(n)) {
      const e = new Error("newQuantity musí být číslo"); e.status = 400; throw e;
    }
  }
  applyChange(item, { newQuantity }) {
    return { ...item, quantity: Number(newQuantity), updatedAt: new Date().toISOString() };
  }
  validateBusiness(updated) {
    if (updated.quantity < 0) {
      const e = new Error("Výsledné množství nesmí být záporné"); e.status = 400; throw e;
    }
  }
  actionName() { return "edit-quantity"; }
}

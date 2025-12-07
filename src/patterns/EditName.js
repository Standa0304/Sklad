
// src/patterns/EditName.js
import { TemplateEditBase } from "./TemplateEditBase.js";

export class EditName extends TemplateEditBase {
  validateInput(payload) {
    if (!payload?.newName || !String(payload.newName).trim()) {
      const e = new Error("newName je povinné"); e.status = 400; throw e;
    }
  }
  applyChange(item, { newName }) {
    return { ...item, name: String(newName).trim(), updatedAt: new Date().toISOString() };
  }
  actionName() { return "edit-name"; }
}

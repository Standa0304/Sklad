
// src/patterns/EditLocation.js
import { TemplateEditBase } from "./TemplateEditBase.js";

export class EditLocation extends TemplateEditBase {
  validateInput(payload) {
    const loc = payload?.newLocation;
    if (!loc || !String(loc).trim()) {
      const e = new Error("newLocation je povinné"); e.status = 400; throw e;
    }
    // volitelně jednoduchá validace formátu např. A-01-02
    // if (!/^[A-Z]-\d{2}-\d{2}$/.test(String(loc).trim())) { ... }
  }
  applyChange(item, { newLocation }) {
    return { ...item, location: String(newLocation).trim(), updatedAt: new Date().toISOString() };
  }
  actionName() { return "edit-location"; }
}

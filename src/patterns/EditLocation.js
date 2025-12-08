import { TemplateEditBase } from "./TemplateEditBase.js";

export class EditLocation extends TemplateEditBase {
  validateInput(payload) {
    const loc = payload?.newLocation;
    if (!loc || !String(loc).trim()) {
      const e = new Error("newLocation je povinné"); e.status = 400; throw e;
    }
  }
  applyChange(item, { newLocation }) {
    return { ...item, location: String(newLocation).trim(), updatedAt: new Date().toISOString() };
  }
  actionName() { return "edit-location"; }
}
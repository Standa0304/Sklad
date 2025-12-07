
// src/patterns/TemplateEditBase.js
export class TemplateEditBase {
  constructor(repo, logger) {
    this.repo = repo;
    this.logger = logger;
  }

  // Kostra algoritmu (Template Method):
  async run(id, payload) {
    this.validateInput(payload);                   // 1) validace vstupu
    const item = await this.repo.getById(id);      // 2) načti položku
    if (!item) throw Object.assign(new Error("Not found"), { status: 404 });

    const updated = await this.applyChange(item, payload); // 3) konkrétní změna (override)
    this.validateBusiness(updated);                // 4) business validace
    await this.repo.update(id, updated);           // 5) uložení

    try {
      this.logger?.log?.(this.actionName(), { id, payload, updated });
    } catch {}

    return updated;
  }

  // „háčky“ – potomci si je přepíší dle potřeby:
  validateInput(_payload) {}
  applyChange(_item, _payload) { return _item; }
  validateBusiness(_item) {}
  actionName() { return "edit"; }
}


export class TemplateEditBase {
  constructor(repo, logger) {
    this.repo = repo;
    this.logger = logger;
  }

  async run(id, payload) {
    this.validateInput(payload);
    const item = await this.repo.getById(id);
    if (!item) throw Object.assign(new Error("Not found"), { status: 404 });

    const updated = await this.applyChange(item, payload);
    this.validateBusiness(updated);
    await this.repo.update(id, updated);

    try {
      this.logger?.log?.(this.actionName(), { id, payload, updated });
    } catch {}

    return updated;
  }

  validateInput(_payload) {}
  applyChange(_item, _payload) { return _item; }
  validateBusiness(_item) {}
  actionName() { return "edit"; }
}
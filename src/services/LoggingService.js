
// src/services/LoggingService.js
// Čtení audit logů; zapisování děláš typicky přes LoggerSingleton v controllerech.

import LogsRepository from "../repositories/LogsRepository.js";

class LoggingService {
  async list({ limit = 100 } = {}) {
    const n = Number(limit);
    const safeLimit = Number.isFinite(n) ? n : 100;
    return await LogsRepository.list({ limit: safeLimit });
  }
}

export default new LoggingService();

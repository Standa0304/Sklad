
// src/index.js
import app from "./app.js";
import { db } from "./repositories/db/connection.js";  // ← pojmenovaný import

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await db.init();                      // ← inicializace DB schématu
  } catch (e) {
    console.error("DB init failed:", e);  // ← zaloguj, ale neshazuj start
  }

  app.listen(PORT, () => {
    console.log(`Server běží na http://localhost:${PORT}`);
  });
})();

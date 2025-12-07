import express from "express";
import itemsRouter from "./routes/items.routes.js";
import usersRouter from "./routes/users.routes.js";

const app = express();

app.use(express.json());
app.use(express.static("src/public"));

app.use("/api/items", itemsRouter);
app.use("/api/users", usersRouter);

// src/app.js – na konci (error handler)
app.use((err, req, res, next) => {
  const status = err.status || 500;
  // Přátelský log (v konzoli uvidíš stack)
  console.error(`[ERROR] ${req.method} ${req.originalUrl} → ${status}:`, err.stack || err);
  res.status(status).json({ message: err.message || "Server error" });
});


export default app;

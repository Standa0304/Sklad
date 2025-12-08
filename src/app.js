
import express from "express";
import itemsRouter from "./routes/items.routes.js";
import usersRouter from "./routes/users.routes.js";
import positionsRouter from "./routes/positions.routes.js";
import categoriesRouter from "./routes/categories.routes.js";
import reservationsRouter from "./routes/reservations.routes.js";
import logsRouter from "./routes/logs.routes.js";

const app = express();
app.use(express.json());
app.use(express.static("src/public"));

app.use("/api/users", usersRouter);
app.use("/api/items", itemsRouter);
app.use("/api/positions", positionsRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/reservations", reservationsRouter);
app.use("/api/logs", logsRouter);

// error handler
app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  console.error(`[ERROR] ${req.method} ${req.originalUrl} -> ${status}:`, err.stack ?? err);
  res.status(status).json({ message: err.message ?? "Server error" });
});

export default app;

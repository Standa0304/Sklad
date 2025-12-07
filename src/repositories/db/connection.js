
// src/repositories/db/connection.js
import sqlite3 from "sqlite3";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs/promises";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbFile = path.resolve(__dirname, "../../../data/warehouse.db");
const schemaFile = path.resolve(__dirname, "./schema.sql");

const raw = new sqlite3.Database(dbFile);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    raw.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}
function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    raw.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    raw.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

async function init() {
  try {
    await fs.mkdir(path.dirname(dbFile), { recursive: true });
    const schema = await fs.readFile(schemaFile, "utf8");
    await run("PRAGMA journal_mode = WAL;");
    await run("PRAGMA foreign_keys = ON;");
    for (const stmt of schema.split(";")) {
      const sql = stmt.trim();
      if (sql) await run(sql);
    }
  } catch (e) {
    console.error("SQLite init error:", e);
    throw e;
  }
}

export const db = { run, get, all, init };  // ← pojmenovaný export

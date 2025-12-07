
// src/patterns/LoggerSingleton.js
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

// logs.txt bude v /data/logs.txt relativně ke kořeni projektu
const LOG_FILE = path.resolve(__dirname, "../../data/logs.txt");

class LoggerSingleton {
  static instance;

  static getInstance() {
    if (!LoggerSingleton.instance) {
      LoggerSingleton.instance = new LoggerSingleton();
    }
    return LoggerSingleton.instance;
  }

  async log(message, context = {}) {
    const time = new Date().toISOString();
    const line = JSON.stringify({ time, level: "INFO", message, ...context }) + "\n";
    try {
      await fs.appendFile(LOG_FILE, line, "utf8");
    } catch (err) {
      // fallback: neházej chybu do aplikace; logování nesmí zbourat request
      console.error("Logger failed:", err);
    }
  }

  async warn(message, context = {}) {
    const time = new Date().toISOString();
    const line = JSON.stringify({ time, level: "WARN", message, ...context }) + "\n";
    try {
      await fs.appendFile(LOG_FILE, line, "utf8");
    } catch (err) {
      console.error("Logger failed:", err);
    }
  }

  async error(message, context = {}) {
    const time = new Date().toISOString();
    const line = JSON.stringify({ time, level: "ERROR", message, ...context }) + "\n";
    try {
      await fs.appendFile(LOG_FILE, line, "utf8");
    } catch (err) {
      console.error("Logger failed:", err);
    }
  }
}

export default LoggerSingleton.getInstance();

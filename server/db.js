import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = process.env.DB_PATH || path.join(dataDir, 'monitoring.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS speed_readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reading_code TEXT NOT NULL,
    vehicle_id TEXT NOT NULL,
    speed REAL NOT NULL,
    timestamp TEXT NOT NULL,
    is_overspeeding INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    review_notes TEXT,
    reviewed_at TEXT
  );
`);

export default db;

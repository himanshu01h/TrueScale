import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'metrology.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL CHECK(role IN ('user', 'lmo', 'gatc', 'admin')),
    name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    organization TEXT NOT NULL DEFAULT '',
    license_or_badge_id TEXT NOT NULL DEFAULT '',
    jurisdiction TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'pending_approval', 'suspended')),
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK(role IN ('user', 'lmo', 'gatc', 'admin')),
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS instruments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    instrument_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    make TEXT NOT NULL,
    model TEXT NOT NULL,
    serial_number TEXT NOT NULL,
    capacity TEXT NOT NULL,
    accuracy_class TEXT NOT NULL,
    premises_address TEXT NOT NULL,
    district TEXT NOT NULL,
    last_verified_at TEXT,
    valid_until TEXT,
    lifecycle_status TEXT NOT NULL DEFAULT 'unverified' CHECK(lifecycle_status IN ('unverified', 'pending_verification', 'verified', 'expiring_soon', 'expired', 'rejected')),
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_number TEXT NOT NULL UNIQUE,
    owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    instrument_id INTEGER NOT NULL REFERENCES instruments(id) ON DELETE CASCADE,
    application_type TEXT NOT NULL CHECK(application_type IN ('Initial Verification', 'Re-Verification', 'Calibration & Stamping')),
    preferred_date TEXT NOT NULL,
    premises_address TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Submitted' CHECK(status IN ('Submitted', 'Scheduled', 'In Inspection', 'Verified & Certified', 'Rejected')),
    assigned_role TEXT CHECK(assigned_role IN ('lmo', 'gatc')),
    assigned_officer_id INTEGER REFERENCES users(id),
    scheduled_date TEXT,
    scheduled_slot TEXT,
    fee_amount INTEGER NOT NULL DEFAULT 1500,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS attachments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    uploaded_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    attachment_kind TEXT NOT NULL CHECK(attachment_kind IN ('instrument_photo', 'supporting_doc', 'inspection_photo', 'seal_photo')),
    data_url TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS inspections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL UNIQUE REFERENCES applications(id) ON DELETE CASCADE,
    inspector_id INTEGER NOT NULL REFERENCES users(id),
    inspector_role TEXT NOT NULL CHECK(inspector_role IN ('lmo', 'gatc')),
    reference_standard TEXT NOT NULL,
    zero_error TEXT NOT NULL,
    load_test_25 TEXT NOT NULL,
    load_test_50 TEXT NOT NULL,
    load_test_100 TEXT NOT NULL,
    eccentricity_result TEXT NOT NULL,
    seal_integrity TEXT NOT NULL,
    gps_coordinates TEXT NOT NULL DEFAULT '',
    field_mode INTEGER NOT NULL DEFAULT 0,
    observations TEXT NOT NULL,
    verdict TEXT NOT NULL CHECK(verdict IN ('Approved', 'Rejected')),
    inspected_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    certificate_number TEXT NOT NULL UNIQUE,
    application_id INTEGER NOT NULL UNIQUE REFERENCES applications(id),
    instrument_id INTEGER NOT NULL REFERENCES instruments(id),
    owner_id INTEGER NOT NULL REFERENCES users(id),
    issued_by_id INTEGER NOT NULL REFERENCES users(id),
    issued_by_role TEXT NOT NULL CHECK(issued_by_role IN ('lmo', 'gatc')),
    issued_at TEXT NOT NULL,
    valid_until TEXT NOT NULL,
    verification_hash TEXT NOT NULL,
    qr_data_url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Revoked', 'Expired'))
  );

  CREATE TABLE IF NOT EXISTS enforcement_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    officer_id INTEGER NOT NULL REFERENCES users(id),
    trader_name TEXT NOT NULL,
    location TEXT NOT NULL,
    violation_type TEXT NOT NULL,
    action_taken TEXT NOT NULL,
    penalty_amount INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Open' CHECK(status IN ('Open', 'Compounded', 'Resolved')),
    logged_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    instrument_id INTEGER REFERENCES instruments(id) ON DELETE CASCADE,
    alert_type TEXT NOT NULL CHECK(alert_type IN ('expiry_warning', 'overdue', 'schedule_update', 'certificate_issued', 'enforcement')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_id INTEGER,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

export function writeAuditLog(
  actorId: number | null,
  actorRole: string,
  action: string,
  target: string,
  details: string
) {
  db.prepare(
    `INSERT INTO audit_logs (actor_id, actor_role, action, target, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(actorId, actorRole, action, target, details, new Date().toISOString());
}

export function createAlert(
  userId: number,
  instrumentId: number | null,
  alertType: 'expiry_warning' | 'overdue' | 'schedule_update' | 'certificate_issued' | 'enforcement',
  title: string,
  message: string
) {
  db.prepare(
    `INSERT INTO alerts (user_id, instrument_id, alert_type, title, message, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`
  ).run(userId, instrumentId, alertType, title, message, new Date().toISOString());
}

export function syncValidityStatuses() {
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const rows = db
    .prepare(
      `SELECT id, owner_id, instrument_code, name, valid_until, lifecycle_status
       FROM instruments
       WHERE valid_until IS NOT NULL`
    )
    .all() as Array<{
      id: number;
      owner_id: number;
      instrument_code: string;
      name: string;
      valid_until: string;
      lifecycle_status: string;
    }>;

  for (const inst of rows) {
    const expiry = new Date(inst.valid_until);
    if (Number.isNaN(expiry.getTime())) continue;

    let nextStatus = inst.lifecycle_status;
    if (expiry < now && inst.lifecycle_status !== 'pending_verification' && inst.lifecycle_status !== 'expired') {
      nextStatus = 'expired';
      db.prepare(`UPDATE instruments SET lifecycle_status = 'expired' WHERE id = ?`).run(inst.id);
      db.prepare(`UPDATE certificates SET status = 'Expired' WHERE instrument_id = ? AND status = 'Active'`).run(inst.id);

      const existing = db
        .prepare(
          `SELECT id FROM alerts WHERE user_id = ? AND instrument_id = ? AND alert_type = 'overdue'`
        )
        .get(inst.owner_id, inst.id);
      if (!existing) {
        createAlert(
          inst.owner_id,
          inst.id,
          'overdue',
          'Verification Expired — Immediate Re-Verification Required',
          `Instrument ${inst.name} (${inst.instrument_code}) verification expired on ${inst.valid_until.slice(0, 10)}. Submit a re-verification application to remain compliant.`
        );
      }
    } else if (
      expiry >= now &&
      expiry <= in30Days &&
      inst.lifecycle_status === 'verified'
    ) {
      nextStatus = 'expiring_soon';
      db.prepare(`UPDATE instruments SET lifecycle_status = 'expiring_soon' WHERE id = ?`).run(inst.id);

      const existing = db
        .prepare(
          `SELECT id FROM alerts WHERE user_id = ? AND instrument_id = ? AND alert_type = 'expiry_warning'`
        )
        .get(inst.owner_id, inst.id);
      if (!existing) {
        createAlert(
          inst.owner_id,
          inst.id,
          'expiry_warning',
          'Verification Expiring Within 30 Days',
          `Instrument ${inst.name} (${inst.instrument_code}) is due for re-verification before ${inst.valid_until.slice(0, 10)}.`
        );
      }
    }
    void nextStatus;
  }
}

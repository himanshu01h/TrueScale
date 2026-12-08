import crypto from 'node:crypto';
import express, { type Request, type Response } from 'express';
import QRCode from 'qrcode';
import {
  createSession,
  hashPassword,
  requireAuth,
  requireRole,
  resolveSession,
  verifyPassword,
  type UserRole,
} from './auth.ts';
import { createAlert, db, syncValidityStatuses, writeAuditLog } from './db.ts';

const CERT_HMAC_SECRET =
  process.env.CERT_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

function isValidEmailOrUsername(value: string): boolean {
  return typeof value === 'string' && value.trim().length >= 3 && value.trim().length <= 120;
}

function getAppBaseUrl(req: Request): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

function computeValidityMonths(category: string): number {
  const lower = category.toLowerCase();
  if (lower.includes('weight') && !lower.includes('weighbridge') && !lower.includes('scale')) {
    return 24;
  }
  return 12;
}

function validateAttachment(item: unknown): {
  file_name: string;
  mime_type: string;
  file_size: number;
  attachment_kind: 'instrument_photo' | 'supporting_doc' | 'inspection_photo' | 'seal_photo';
  data_url: string;
} | null {
  if (!item || typeof item !== 'object') return null;
  const obj = item as Record<string, unknown>;
  const file_name = typeof obj.file_name === 'string' ? obj.file_name.trim().slice(0, 140) : '';
  const mime_type = typeof obj.mime_type === 'string' ? obj.mime_type.trim() : '';
  const data_url = typeof obj.data_url === 'string' ? obj.data_url : '';
  const kindRaw = typeof obj.attachment_kind === 'string' ? obj.attachment_kind : 'supporting_doc';
  const attachment_kind =
    kindRaw === 'instrument_photo' ||
    kindRaw === 'supporting_doc' ||
    kindRaw === 'inspection_photo' ||
    kindRaw === 'seal_photo'
      ? kindRaw
      : 'supporting_doc';

  if (!file_name || !ALLOWED_MIME_TYPES.has(mime_type)) return null;
  if (!data_url.startsWith(`data:${mime_type};base64,`)) return null;
  // Max ~2MB decoded
  if (data_url.length > 2_800_000) return null;

  const base64Part = data_url.split(',')[1] || '';
  const file_size = Math.floor((base64Part.length * 3) / 4);
  return { file_name, mime_type, file_size, attachment_kind, data_url };
}

function sanitizeUser(row: Record<string, unknown>) {
  return {
    id: row.id,
    role: row.role,
    name: row.name,
    username: row.username,
    email: row.email,
    phone: row.phone,
    organization: row.organization,
    license_or_badge_id: row.license_or_badge_id,
    jurisdiction: row.jurisdiction,
    address: row.address,
    status: row.status,
    created_at: row.created_at,
  };
}

export function createApiRouter() {
  const router = express.Router();

  // ==================== AUTH & BOOTSTRAP ====================
  router.get('/auth/bootstrap-status', (_req: Request, res: Response) => {
    const adminRow = db
      .prepare(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`)
      .get();
    const envConfigured = Boolean(
      process.env.ADMIN_BOOT_PASSWORD && process.env.ADMIN_BOOT_PASSWORD.trim().length > 0
    );
    res.json({
      adminConfigured: Boolean(adminRow) || envConfigured,
      envPasswordConfigured: envConfigured,
    });
  });

  router.post('/auth/bootstrap-admin', (req: Request, res: Response) => {
    const active = resolveSession(req);
    if (active) {
      res.status(409).json({
        error: 'Please logout from your current session before setting up an administrator account.',
      });
      return;
    }

    const envPass = process.env.ADMIN_BOOT_PASSWORD?.trim();
    const existingAdmin = db
      .prepare(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`)
      .get();
    if (envPass || existingAdmin) {
      res.status(403).json({ error: 'Administrator setup is already locked.' });
      return;
    }

    const { name, email, username, phone, password } = req.body ?? {};
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      !isValidEmailOrUsername(email) ||
      !isValidEmailOrUsername(username) ||
      typeof phone !== 'string' ||
      phone.trim().length < 7 ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      res.status(400).json({
        error: 'Valid name, email, username, phone, and password (min 8 chars) are required.',
      });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();
    const dup = db
      .prepare(`SELECT id FROM users WHERE email = ? OR username = ?`)
      .get(cleanEmail, cleanUsername);
    if (dup) {
      res.status(409).json({ error: 'Email or username is already registered.' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO users (role, name, username, email, phone, organization, license_or_badge_id, jurisdiction, address, password_hash, status, created_at)
         VALUES ('admin', ?, ?, ?, ?, 'Department of Consumer Affairs - Legal Metrology', 'ADMIN-CENTRAL-01', 'National Portal', '', ?, 'active', ?)`
      )
      .run(
        name.trim(),
        cleanUsername,
        cleanEmail,
        phone.trim(),
        hashPassword(password),
        now
      );

    const userId = Number(result.lastInsertRowid);
    const userRow = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as Record<string, unknown>;
    const token = createSession(userId, 'admin');
    writeAuditLog(userId, 'admin', 'BOOTSTRAP_ADMIN', `user:${userId}`, 'First-run administrator claimed');
    res.status(201).json({ token, user: sanitizeUser(userRow) });
  });

  router.post('/auth/signup', (req: Request, res: Response) => {
    const active = resolveSession(req);
    if (active) {
      res.status(409).json({
        error: `Active session detected (${active.user.role.toUpperCase()}). Please logout and return to the landing page before registering or signing in as another role.`,
      });
      return;
    }

    const { phone, name, identifier, password, organization, address } = req.body ?? {};
    if (
      typeof phone !== 'string' ||
      phone.trim().length < 7 ||
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      !isValidEmailOrUsername(identifier) ||
      typeof password !== 'string' ||
      password.length < 6
    ) {
      res.status(400).json({
        error: 'Phone number, full name, email/username, and password (min 6 characters) are required.',
      });
      return;
    }

    const cleanId = identifier.trim().toLowerCase();
    const isEmail = cleanId.includes('@');
    const email = isEmail ? cleanId : `${cleanId}@user.lmportal.local`;
    const username = isEmail ? cleanId.split('@')[0] + '_' + crypto.randomBytes(2).toString('hex') : cleanId;

    const existing = db
      .prepare(`SELECT id FROM users WHERE email = ? OR username = ?`)
      .get(email, cleanId);
    if (existing) {
      res.status(409).json({ error: 'An account with this Email ID / Username already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO users (role, name, username, email, phone, organization, license_or_badge_id, jurisdiction, address, password_hash, status, created_at)
         VALUES ('user', ?, ?, ?, ?, ?, '', '', ?, ?, 'active', ?)`
      )
      .run(
        name.trim(),
        username,
        email,
        phone.trim(),
        typeof organization === 'string' ? organization.trim() : '',
        typeof address === 'string' ? address.trim() : '',
        hashPassword(password),
        now
      );

    const userId = Number(result.lastInsertRowid);
    const userRow = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as Record<string, unknown>;
    const token = createSession(userId, 'user');
    writeAuditLog(userId, 'user', 'USER_SIGNUP', `user:${userId}`, 'User account registered via portal');
    res.status(201).json({ token, user: sanitizeUser(userRow) });
  });

  router.post('/auth/register-stakeholder', (req: Request, res: Response) => {
    const active = resolveSession(req);
    if (active) {
      res.status(409).json({
        error: 'Please logout from your active session before submitting a new stakeholder registration.',
      });
      return;
    }

    const { role, name, email, username, phone, organization, license_or_badge_id, jurisdiction, password } =
      req.body ?? {};

    if (role !== 'lmo' && role !== 'gatc') {
      res.status(400).json({ error: 'Stakeholder registration is only for State LMO or GATC roles.' });
      return;
    }
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      !isValidEmailOrUsername(email) ||
      !isValidEmailOrUsername(username) ||
      typeof phone !== 'string' ||
      phone.trim().length < 7 ||
      typeof organization !== 'string' ||
      organization.trim().length < 2 ||
      typeof license_or_badge_id !== 'string' ||
      license_or_badge_id.trim().length < 3 ||
      typeof jurisdiction !== 'string' ||
      jurisdiction.trim().length < 2 ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      res.status(400).json({
        error: 'All officer/centre identification fields and password (min 8 chars) are required.',
      });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();
    const dup = db
      .prepare(`SELECT id FROM users WHERE email = ? OR username = ?`)
      .get(cleanEmail, cleanUsername);
    if (dup) {
      res.status(409).json({ error: 'Email or username is already registered.' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO users (role, name, username, email, phone, organization, license_or_badge_id, jurisdiction, address, password_hash, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, 'pending_approval', ?)`
      )
      .run(
        role,
        name.trim(),
        cleanUsername,
        cleanEmail,
        phone.trim(),
        organization.trim(),
        license_or_badge_id.trim(),
        jurisdiction.trim(),
        hashPassword(password),
        now
      );

    const userId = Number(result.lastInsertRowid);
    writeAuditLog(
      userId,
      role,
      'STAKEHOLDER_REGISTRATION_SUBMITTED',
      `user:${userId}`,
      `${role.toUpperCase()} registration pending administrator approval`
    );

    res.status(201).json({
      message: `${role.toUpperCase()} registration submitted. An Administrator must approve and activate your credentials before sign-in.`,
      status: 'pending_approval',
    });
  });

  router.post('/auth/login', (req: Request, res: Response) => {
    const active = resolveSession(req);
    if (active) {
      res.status(409).json({
        error: `You are currently logged in as ${active.user.role.toUpperCase()}. Please logout and return to the landing page before logging in as another role.`,
      });
      return;
    }

    const { identifier, password, role } = req.body ?? {};
    if (
      !isValidEmailOrUsername(identifier) ||
      typeof password !== 'string' ||
      password.length === 0 ||
      (role !== 'user' && role !== 'lmo' && role !== 'gatc' && role !== 'admin')
    ) {
      res.status(400).json({ error: 'Valid role, Email ID / Username, and password are required.' });
      return;
    }

    const cleanId = identifier.trim().toLowerCase();
    const envAdminPass = process.env.ADMIN_BOOT_PASSWORD?.trim();

    if (role === 'admin' && envAdminPass) {
      const expectedDigest = crypto.createHash('sha256').update(envAdminPass).digest();
      const providedDigest = crypto.createHash('sha256').update(password).digest();
      if (!crypto.timingSafeEqual(expectedDigest, providedDigest)) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }

      let adminRow = db
        .prepare(`SELECT * FROM users WHERE role = 'admin' AND (email = ? OR username = ?) LIMIT 1`)
        .get(cleanId, cleanId) as Record<string, unknown> | undefined;

      if (!adminRow) {
        adminRow = db
          .prepare(`SELECT * FROM users WHERE role = 'admin' LIMIT 1`)
          .get() as Record<string, unknown> | undefined;
      }

      if (!adminRow) {
        const now = new Date().toISOString();
        const email = cleanId.includes('@') ? cleanId : `${cleanId}@admin.lmportal.gov`;
        const username = cleanId.includes('@') ? cleanId.split('@')[0] : cleanId;
        const ins = db
          .prepare(
            `INSERT INTO users (role, name, username, email, phone, organization, license_or_badge_id, jurisdiction, address, password_hash, status, created_at)
             VALUES ('admin', 'Portal Administrator', ?, ?, '011-23380000', 'Department of Consumer Affairs - Legal Metrology', 'ADMIN-ENV-01', 'National Portal', '', ?, 'active', ?)`
          )
          .run(username, email, hashPassword(envAdminPass), now);
        adminRow = db
          .prepare(`SELECT * FROM users WHERE id = ?`)
          .get(Number(ins.lastInsertRowid)) as Record<string, unknown>;
      }

      const token = createSession(Number(adminRow.id), 'admin');
      writeAuditLog(Number(adminRow.id), 'admin', 'LOGIN', `user:${adminRow.id}`, 'Admin authenticated');
      res.json({ token, user: sanitizeUser(adminRow) });
      return;
    }

    const userRow = db
      .prepare(`SELECT * FROM users WHERE email = ? OR username = ? LIMIT 1`)
      .get(cleanId, cleanId) as (Record<string, unknown> & { password_hash: string; role: UserRole; status: string }) | undefined;

    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      res.status(401).json({ error: 'Invalid Email ID / Username or password.' });
      return;
    }

    if (userRow.role !== role) {
      res.status(403).json({
        error: `This account is registered under the "${userRow.role.toUpperCase()}" role. Please select the matching role card to sign in.`,
      });
      return;
    }

    if (userRow.status === 'pending_approval') {
      res.status(403).json({
        error: 'Your stakeholder registration is pending Administrator approval.',
      });
      return;
    }

    if (userRow.status !== 'active') {
      res.status(403).json({ error: 'This account is currently suspended.' });
      return;
    }

    const token = createSession(Number(userRow.id), userRow.role);
    writeAuditLog(Number(userRow.id), userRow.role, 'LOGIN', `user:${userRow.id}`, `${userRow.role.toUpperCase()} signed in`);
    res.json({ token, user: sanitizeUser(userRow) });
  });

  router.post('/auth/logout', requireAuth, (req: Request, res: Response) => {
    const auth = req.auth!;
    db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(auth.tokenHash);
    writeAuditLog(auth.user.id, auth.user.role, 'LOGOUT', `user:${auth.user.id}`, 'Session terminated');
    res.json({ ok: true });
  });

  router.get('/auth/me', requireAuth, (req: Request, res: Response) => {
    res.json({ user: req.auth!.user });
  });

  router.patch('/auth/profile', requireAuth, (req: Request, res: Response) => {
    const auth = req.auth!;
    const { name, phone, organization, jurisdiction, address } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2 || typeof phone !== 'string' || phone.trim().length < 7) {
      res.status(400).json({ error: 'Valid name and phone number are required.' });
      return;
    }

    db.prepare(
      `UPDATE users SET name = ?, phone = ?, organization = ?, jurisdiction = ?, address = ? WHERE id = ?`
    ).run(
      name.trim(),
      phone.trim(),
      typeof organization === 'string' ? organization.trim() : auth.user.organization,
      typeof jurisdiction === 'string' ? jurisdiction.trim() : auth.user.jurisdiction,
      typeof address === 'string' ? address.trim() : auth.user.address,
      auth.user.id
    );

    const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(auth.user.id) as Record<string, unknown>;
    writeAuditLog(auth.user.id, auth.user.role, 'UPDATE_PROFILE', `user:${auth.user.id}`, 'Updated stakeholder profile');
    res.json({ user: sanitizeUser(updated) });
  });

  // ==================== USER ROLE ROUTES ====================
  router.get('/user/overview', requireAuth, requireRole('user'), (req: Request, res: Response) => {
    syncValidityStatuses();
    const userId = req.auth!.user.id;

    const instruments = db
      .prepare(`SELECT * FROM instruments WHERE owner_id = ? ORDER BY created_at DESC`)
      .all(userId);

    const applications = db
      .prepare(
        `SELECT a.*, i.instrument_code, i.name AS instrument_name, i.category, i.serial_number,
                i.make, i.model, i.capacity, i.accuracy_class,
                u.name AS assigned_officer_name, u.organization AS assigned_officer_org,
                c.certificate_number, c.valid_until AS cert_valid_until, c.status AS cert_status,
                ins.verdict, ins.observations, ins.inspected_at
         FROM applications a
         JOIN instruments i ON i.id = a.instrument_id
         LEFT JOIN users u ON u.id = a.assigned_officer_id
         LEFT JOIN certificates c ON c.application_id = a.id
         LEFT JOIN inspections ins ON ins.application_id = a.id
         WHERE a.owner_id = ?
         ORDER BY a.created_at DESC`
      )
      .all(userId);

    const certificates = db
      .prepare(
        `SELECT c.*, i.instrument_code, i.name AS instrument_name, i.category, i.serial_number, i.capacity,
                u.name AS issued_by_name, u.organization AS issued_by_org
         FROM certificates c
         JOIN instruments i ON i.id = c.instrument_id
         JOIN users u ON u.id = c.issued_by_id
         WHERE c.owner_id = ?
         ORDER BY c.issued_at DESC`
      )
      .all(userId);

    const alerts = db
      .prepare(`SELECT * FROM alerts WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`)
      .all(userId);

    const attachments = db
      .prepare(
        `SELECT at.id, at.application_id, at.file_name, at.mime_type, at.file_size, at.attachment_kind, at.created_at
         FROM attachments at
         JOIN applications a ON a.id = at.application_id
         WHERE a.owner_id = ?`
      )
      .all(userId);

    res.json({ instruments, applications, certificates, alerts, attachments });
  });

  router.post('/user/instruments', requireAuth, requireRole('user'), (req: Request, res: Response) => {
    const userId = req.auth!.user.id;
    const { name, category, make, model, serial_number, capacity, accuracy_class, premises_address, district } =
      req.body ?? {};

    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      typeof category !== 'string' ||
      typeof make !== 'string' ||
      typeof model !== 'string' ||
      typeof serial_number !== 'string' ||
      typeof capacity !== 'string' ||
      typeof accuracy_class !== 'string' ||
      typeof premises_address !== 'string' ||
      typeof district !== 'string'
    ) {
      res.status(400).json({ error: 'All instrument specification fields are required.' });
      return;
    }

    const countRow = db.prepare(`SELECT COUNT(*) AS cnt FROM instruments`).get() as { cnt: number };
    const code = `INST-${new Date().getFullYear()}-${String(countRow.cnt + 1).padStart(4, '0')}`;
    const now = new Date().toISOString();

    const result = db
      .prepare(
        `INSERT INTO instruments (owner_id, instrument_code, name, category, make, model, serial_number, capacity, accuracy_class, premises_address, district, lifecycle_status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unverified', ?)`
      )
      .run(
        userId,
        code,
        name.trim(),
        category.trim(),
        make.trim(),
        model.trim(),
        serial_number.trim(),
        capacity.trim(),
        accuracy_class.trim(),
        premises_address.trim(),
        district.trim(),
        now
      );

    const created = db.prepare(`SELECT * FROM instruments WHERE id = ?`).get(Number(result.lastInsertRowid));
    writeAuditLog(userId, 'user', 'REGISTER_INSTRUMENT', code, `Registered ${name.trim()}`);
    res.status(201).json({ instrument: created });
  });

  router.post('/user/applications', requireAuth, requireRole('user'), (req: Request, res: Response) => {
    const userId = req.auth!.user.id;
    const { instrument_id, application_type, preferred_date, premises_address, notes, attachments } = req.body ?? {};

    const inst = db
      .prepare(`SELECT * FROM instruments WHERE id = ? AND owner_id = ?`)
      .get(Number(instrument_id), userId) as Record<string, unknown> | undefined;

    if (!inst) {
      res.status(404).json({ error: 'Instrument not found in your account.' });
      return;
    }

    if (
      application_type !== 'Initial Verification' &&
      application_type !== 'Re-Verification' &&
      application_type !== 'Calibration & Stamping'
    ) {
      res.status(400).json({ error: 'Invalid application type.' });
      return;
    }

    if (typeof preferred_date !== 'string' || preferred_date.trim().length < 8) {
      res.status(400).json({ error: 'Preferred verification date is required.' });
      return;
    }

    const validatedAttachments: NonNullable<ReturnType<typeof validateAttachment>>[] = [];
    if (Array.isArray(attachments)) {
      for (const item of attachments.slice(0, 4)) {
        const clean = validateAttachment(item);
        if (!clean) {
          res.status(400).json({ error: 'Invalid attachment. Allowed: PNG, JPEG, WEBP, PDF up to 2MB.' });
          return;
        }
        validatedAttachments.push(clean);
      }
    }

    const countRow = db.prepare(`SELECT COUNT(*) AS cnt FROM applications`).get() as { cnt: number };
    const appNumber = `LMV-${new Date().getFullYear()}-${String(countRow.cnt + 1).padStart(4, '0')}`;
    const now = new Date().toISOString();
    const feeAmount =
      application_type === 'Calibration & Stamping' ? 2200 : application_type === 'Re-Verification' ? 1200 : 1500;

    const ins = db
      .prepare(
        `INSERT INTO applications (application_number, owner_id, instrument_id, application_type, preferred_date, premises_address, notes, status, fee_amount, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Submitted', ?, ?, ?)`
      )
      .run(
        appNumber,
        userId,
        Number(instrument_id),
        application_type,
        preferred_date.trim(),
        typeof premises_address === 'string' && premises_address.trim()
          ? premises_address.trim()
          : String(inst.premises_address),
        typeof notes === 'string' ? notes.trim() : '',
        feeAmount,
        now,
        now
      );

    const appId = Number(ins.lastInsertRowid);
    for (const att of validatedAttachments) {
      db.prepare(
        `INSERT INTO attachments (application_id, uploaded_by, file_name, mime_type, file_size, attachment_kind, data_url, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(appId, userId, att.file_name, att.mime_type, att.file_size, att.attachment_kind, att.data_url, now);
    }

    db.prepare(`UPDATE instruments SET lifecycle_status = 'pending_verification' WHERE id = ?`).run(
      Number(instrument_id)
    );

    createAlert(
      userId,
      Number(instrument_id),
      'schedule_update',
      'Verification Application Submitted',
      `Application ${appNumber} for ${String(inst.name)} has been submitted and is awaiting scheduling.`
    );
    writeAuditLog(userId, 'user', 'SUBMIT_APPLICATION', appNumber, `${application_type} submitted`);

    res.status(201).json({ application_number: appNumber, id: appId });
  });

  router.post('/user/alerts/:id/read', requireAuth, requireRole('user'), (req: Request, res: Response) => {
    db.prepare(`UPDATE alerts SET is_read = 1 WHERE id = ? AND user_id = ?`).run(
      Number(req.params.id),
      req.auth!.user.id
    );
    res.json({ ok: true });
  });

  router.get('/user/certificates/:certNumber', requireAuth, requireRole('user'), (req: Request, res: Response) => {
    const cert = db
      .prepare(
        `SELECT c.*, i.instrument_code, i.name AS instrument_name, i.category, i.make, i.model,
                i.serial_number, i.capacity, i.accuracy_class, i.premises_address, i.district,
                owner.name AS owner_name, owner.organization AS owner_org,
                officer.name AS issued_by_name, officer.organization AS issued_by_org,
                officer.license_or_badge_id AS officer_badge,
                ins.reference_standard, ins.zero_error, ins.load_test_25, ins.load_test_50,
                ins.load_test_100, ins.eccentricity_result, ins.seal_integrity, ins.observations
         FROM certificates c
         JOIN instruments i ON i.id = c.instrument_id
         JOIN users owner ON owner.id = c.owner_id
         JOIN users officer ON officer.id = c.issued_by_id
         JOIN inspections ins ON ins.application_id = c.application_id
         WHERE c.certificate_number = ? AND c.owner_id = ?`
      )
      .get(req.params.certNumber, req.auth!.user.id);

    if (!cert) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    res.json({ certificate: cert });
  });

  // ==================== SHARED INSPECTION HELPER FOR LMO & GATC ====================
  async function handleSchedule(req: Request, res: Response, role: 'lmo' | 'gatc') {
    const officerId = req.auth!.user.id;
    const appId = Number(req.params.id);
    const { scheduled_date, scheduled_slot } = req.body ?? {};

    if (typeof scheduled_date !== 'string' || scheduled_date.trim().length < 8 || typeof scheduled_slot !== 'string') {
      res.status(400).json({ error: 'Scheduled date and time slot are required.' });
      return;
    }

    const app = db.prepare(`SELECT * FROM applications WHERE id = ?`).get(appId) as
      | (Record<string, unknown> & { owner_id: number; instrument_id: number; application_number: string; assigned_role: string | null; assigned_officer_id: number | null })
      | undefined;

    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    if (app.assigned_role && app.assigned_role !== role) {
      res.status(403).json({ error: `This application is assigned to ${app.assigned_role.toUpperCase()}.` });
      return;
    }

    if (app.assigned_officer_id && app.assigned_officer_id !== officerId) {
      res.status(403).json({ error: 'This application is assigned to another officer.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE applications
       SET assigned_role = ?, assigned_officer_id = ?, scheduled_date = ?, scheduled_slot = ?, status = 'Scheduled', updated_at = ?
       WHERE id = ?`
    ).run(role, officerId, scheduled_date.trim(), scheduled_slot.trim(), now, appId);

    createAlert(
      app.owner_id,
      app.instrument_id,
      'schedule_update',
      `Verification Scheduled (${app.application_number})`,
      `Your verification has been scheduled for ${scheduled_date.trim()} (${scheduled_slot.trim()}) with ${req.auth!.user.name} (${role.toUpperCase()}).`
    );
    writeAuditLog(officerId, role, 'SCHEDULE_VERIFICATION', app.application_number, `Scheduled for ${scheduled_date}`);
    res.json({ ok: true });
  }

  async function handleInspect(req: Request, res: Response, role: 'lmo' | 'gatc') {
    const officerId = req.auth!.user.id;
    const appId = Number(req.params.id);
    const {
      reference_standard,
      zero_error,
      load_test_25,
      load_test_50,
      load_test_100,
      eccentricity_result,
      seal_integrity,
      gps_coordinates,
      field_mode,
      observations,
      verdict,
      attachments,
    } = req.body ?? {};

    if (
      typeof reference_standard !== 'string' ||
      typeof zero_error !== 'string' ||
      typeof load_test_25 !== 'string' ||
      typeof load_test_50 !== 'string' ||
      typeof load_test_100 !== 'string' ||
      typeof eccentricity_result !== 'string' ||
      typeof seal_integrity !== 'string' ||
      typeof observations !== 'string' ||
      (verdict !== 'Approved' && verdict !== 'Rejected')
    ) {
      res.status(400).json({ error: 'All inspection observation fields and verdict are required.' });
      return;
    }

    const app = db
      .prepare(
        `SELECT a.*, i.category, i.name AS instrument_name, i.instrument_code
         FROM applications a
         JOIN instruments i ON i.id = a.instrument_id
         WHERE a.id = ?`
      )
      .get(appId) as
      | (Record<string, unknown> & {
          id: number;
          owner_id: number;
          instrument_id: number;
          application_number: string;
          assigned_role: string | null;
          assigned_officer_id: number | null;
          status: string;
          category: string;
          instrument_name: string;
          instrument_code: string;
        })
      | undefined;

    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    if (app.status === 'Verified & Certified' || app.status === 'Rejected') {
      res.status(409).json({ error: 'Inspection has already been finalized for this application.' });
      return;
    }

    if (app.assigned_role && app.assigned_role !== role) {
      res.status(403).json({ error: `This application belongs to ${app.assigned_role.toUpperCase()}.` });
      return;
    }
    if (app.assigned_officer_id && app.assigned_officer_id !== officerId) {
      res.status(403).json({ error: 'This application is assigned to another officer.' });
      return;
    }

    const validatedAttachments: NonNullable<ReturnType<typeof validateAttachment>>[] = [];
    if (Array.isArray(attachments)) {
      for (const item of attachments.slice(0, 3)) {
        const clean = validateAttachment(item);
        if (!clean) {
          res.status(400).json({ error: 'Invalid inspection attachment.' });
          return;
        }
        validatedAttachments.push(clean);
      }
    }

    const now = new Date();
    const nowIso = now.toISOString();

    db.prepare(
      `INSERT INTO inspections (application_id, inspector_id, inspector_role, reference_standard, zero_error, load_test_25, load_test_50, load_test_100, eccentricity_result, seal_integrity, gps_coordinates, field_mode, observations, verdict, inspected_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      appId,
      officerId,
      role,
      reference_standard.trim(),
      zero_error.trim(),
      load_test_25.trim(),
      load_test_50.trim(),
      load_test_100.trim(),
      eccentricity_result.trim(),
      seal_integrity.trim(),
      typeof gps_coordinates === 'string' ? gps_coordinates.trim() : '',
      field_mode ? 1 : 0,
      observations.trim(),
      verdict,
      nowIso
    );

    for (const att of validatedAttachments) {
      db.prepare(
        `INSERT INTO attachments (application_id, uploaded_by, file_name, mime_type, file_size, attachment_kind, data_url, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(appId, officerId, att.file_name, att.mime_type, att.file_size, att.attachment_kind, att.data_url, nowIso);
    }

    if (verdict === 'Approved') {
      const months = computeValidityMonths(app.category);
      const validUntil = new Date(now);
      validUntil.setMonth(validUntil.getMonth() + months);
      const validUntilIso = validUntil.toISOString();

      const certCount = db.prepare(`SELECT COUNT(*) AS cnt FROM certificates`).get() as { cnt: number };
      const certNumber = `CERT-LM-${now.getFullYear()}-${String(certCount.cnt + 1).padStart(5, '0')}`;
      const verificationHash = crypto
        .createHmac('sha256', CERT_HMAC_SECRET)
        .update(`${certNumber}|${app.instrument_code}|${nowIso}|${validUntilIso}|${officerId}`)
        .digest('hex');

      const verifyUrl = `${getAppBaseUrl(req)}/?view=verify&cert=${encodeURIComponent(certNumber)}`;
      const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        width: 240,
        margin: 1,
        color: { dark: '#071b4e', light: '#ffffff' },
      });

      db.prepare(
        `INSERT INTO certificates (certificate_number, application_id, instrument_id, owner_id, issued_by_id, issued_by_role, issued_at, valid_until, verification_hash, qr_data_url, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active')`
      ).run(
        certNumber,
        appId,
        app.instrument_id,
        app.owner_id,
        officerId,
        role,
        nowIso,
        validUntilIso,
        verificationHash,
        qrDataUrl
      );

      db.prepare(
        `UPDATE applications
         SET status = 'Verified & Certified', assigned_role = ?, assigned_officer_id = ?, updated_at = ?
         WHERE id = ?`
      ).run(role, officerId, nowIso, appId);

      db.prepare(
        `UPDATE instruments
         SET lifecycle_status = 'verified', last_verified_at = ?, valid_until = ?
         WHERE id = ?`
      ).run(nowIso, validUntilIso, app.instrument_id);

      createAlert(
        app.owner_id,
        app.instrument_id,
        'certificate_issued',
        `Digital Verification Certificate Issued (${certNumber})`,
        `${app.instrument_name} (${app.instrument_code}) passed inspection and is certified until ${validUntilIso.slice(0, 10)}.`
      );
      writeAuditLog(officerId, role, 'ISSUE_CERTIFICATE', certNumber, `Approved ${app.application_number}`);
      res.json({ ok: true, verdict: 'Approved', certificate_number: certNumber });
    } else {
      db.prepare(
        `UPDATE applications
         SET status = 'Rejected', assigned_role = ?, assigned_officer_id = ?, updated_at = ?
         WHERE id = ?`
      ).run(role, officerId, nowIso, appId);

      db.prepare(`UPDATE instruments SET lifecycle_status = 'rejected' WHERE id = ?`).run(app.instrument_id);

      createAlert(
        app.owner_id,
        app.instrument_id,
        'enforcement',
        `Verification Rejected (${app.application_number})`,
        `${app.instrument_name} failed inspection. Remarks: ${observations.trim()}`
      );
      writeAuditLog(officerId, role, 'REJECT_VERIFICATION', app.application_number, observations.trim());
      res.json({ ok: true, verdict: 'Rejected' });
    }
  }

  // ==================== LMO ROLE ROUTES ====================
  router.get('/lmo/overview', requireAuth, requireRole('lmo'), (req: Request, res: Response) => {
    syncValidityStatuses();
    const officerId = req.auth!.user.id;

    const assignedApplications = db
      .prepare(
        `SELECT a.id, a.application_number, a.application_type, a.preferred_date, a.premises_address,
                a.notes, a.status, a.scheduled_date, a.scheduled_slot, a.fee_amount, a.created_at,
                i.instrument_code, i.name AS instrument_name, i.category, i.make, i.model,
                i.serial_number, i.capacity, i.accuracy_class, i.district,
                owner.name AS applicant_name, owner.organization AS applicant_org,
                c.certificate_number, c.valid_until AS cert_valid_until,
                ins.verdict, ins.observations, ins.inspected_at, ins.field_mode
         FROM applications a
         JOIN instruments i ON i.id = a.instrument_id
         JOIN users owner ON owner.id = a.owner_id
         LEFT JOIN certificates c ON c.application_id = a.id
         LEFT JOIN inspections ins ON ins.application_id = a.id
         WHERE (a.assigned_role = 'lmo' AND a.assigned_officer_id = ?)
            OR (a.assigned_officer_id IS NULL AND a.status = 'Submitted' AND a.application_type != 'Calibration & Stamping')
         ORDER BY a.created_at DESC`
      )
      .all(officerId);

    const certificates = db
      .prepare(
        `SELECT c.*, i.instrument_code, i.name AS instrument_name, i.category, i.serial_number,
                owner.name AS owner_name, owner.organization AS owner_org
         FROM certificates c
         JOIN instruments i ON i.id = c.instrument_id
         JOIN users owner ON owner.id = c.owner_id
         WHERE c.issued_by_id = ? AND c.issued_by_role = 'lmo'
         ORDER BY c.issued_at DESC`
      )
      .all(officerId);

    const enforcementLogs = db
      .prepare(`SELECT * FROM enforcement_logs WHERE officer_id = ? ORDER BY logged_at DESC`)
      .all(officerId);

    const attachments = db
      .prepare(
        `SELECT at.id, at.application_id, at.file_name, at.mime_type, at.attachment_kind, at.data_url
         FROM attachments at
         JOIN applications a ON a.id = at.application_id
         WHERE (a.assigned_role = 'lmo' AND a.assigned_officer_id = ?)
            OR (a.assigned_officer_id IS NULL AND a.status = 'Submitted' AND a.application_type != 'Calibration & Stamping')`
      )
      .all(officerId);

    const expiringAlerts = db
      .prepare(
        `SELECT i.instrument_code, i.name, i.category, i.valid_until, i.lifecycle_status, i.district
         FROM instruments i
         JOIN certificates c ON c.instrument_id = i.id
         WHERE c.issued_by_id = ? AND i.lifecycle_status IN ('expiring_soon', 'expired')
         ORDER BY i.valid_until ASC`
      )
      .all(officerId);

    res.json({ assignedApplications, certificates, enforcementLogs, attachments, expiringAlerts });
  });

  router.post('/lmo/applications/:id/schedule', requireAuth, requireRole('lmo'), (req, res) => {
    void handleSchedule(req, res, 'lmo');
  });

  router.post('/lmo/applications/:id/inspect', requireAuth, requireRole('lmo'), (req, res) => {
    void handleInspect(req, res, 'lmo');
  });

  router.post('/lmo/enforcement', requireAuth, requireRole('lmo'), (req: Request, res: Response) => {
    const officerId = req.auth!.user.id;
    const { trader_name, location, violation_type, action_taken, penalty_amount } = req.body ?? {};
    if (
      typeof trader_name !== 'string' ||
      trader_name.trim().length < 2 ||
      typeof location !== 'string' ||
      typeof violation_type !== 'string' ||
      typeof action_taken !== 'string'
    ) {
      res.status(400).json({ error: 'All enforcement log fields are required.' });
      return;
    }

    const penalty = Number.isFinite(Number(penalty_amount)) ? Math.max(0, Number(penalty_amount)) : 0;
    const now = new Date().toISOString();
    const ins = db
      .prepare(
        `INSERT INTO enforcement_logs (officer_id, trader_name, location, violation_type, action_taken, penalty_amount, status, logged_at)
         VALUES (?, ?, ?, ?, ?, ?, 'Open', ?)`
      )
      .run(officerId, trader_name.trim(), location.trim(), violation_type.trim(), action_taken.trim(), penalty, now);

    writeAuditLog(officerId, 'lmo', 'LOG_ENFORCEMENT', `enforcement:${ins.lastInsertRowid}`, violation_type.trim());
    res.status(201).json({ id: Number(ins.lastInsertRowid) });
  });

  router.patch('/lmo/enforcement/:id', requireAuth, requireRole('lmo'), (req: Request, res: Response) => {
    const officerId = req.auth!.user.id;
    const { status } = req.body ?? {};
    if (status !== 'Open' && status !== 'Compounded' && status !== 'Resolved') {
      res.status(400).json({ error: 'Invalid enforcement status.' });
      return;
    }
    const upd = db
      .prepare(`UPDATE enforcement_logs SET status = ? WHERE id = ? AND officer_id = ?`)
      .run(status, Number(req.params.id), officerId);
    if (upd.changes === 0) {
      res.status(404).json({ error: 'Enforcement record not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // ==================== GATC ROLE ROUTES ====================
  router.get('/gatc/overview', requireAuth, requireRole('gatc'), (req: Request, res: Response) => {
    syncValidityStatuses();
    const officerId = req.auth!.user.id;

    const assignedApplications = db
      .prepare(
        `SELECT a.id, a.application_number, a.application_type, a.preferred_date, a.premises_address,
                a.notes, a.status, a.scheduled_date, a.scheduled_slot, a.fee_amount, a.created_at,
                i.instrument_code, i.name AS instrument_name, i.category, i.make, i.model,
                i.serial_number, i.capacity, i.accuracy_class, i.district,
                owner.name AS applicant_name, owner.organization AS applicant_org,
                c.certificate_number, c.valid_until AS cert_valid_until,
                ins.verdict, ins.observations, ins.inspected_at, ins.field_mode
         FROM applications a
         JOIN instruments i ON i.id = a.instrument_id
         JOIN users owner ON owner.id = a.owner_id
         LEFT JOIN certificates c ON c.application_id = a.id
         LEFT JOIN inspections ins ON ins.application_id = a.id
         WHERE (a.assigned_role = 'gatc' AND a.assigned_officer_id = ?)
            OR (a.assigned_officer_id IS NULL AND a.status = 'Submitted' AND a.application_type = 'Calibration & Stamping')
         ORDER BY a.created_at DESC`
      )
      .all(officerId);

    const certificates = db
      .prepare(
        `SELECT c.*, i.instrument_code, i.name AS instrument_name, i.category, i.serial_number,
                owner.name AS owner_name, owner.organization AS owner_org
         FROM certificates c
         JOIN instruments i ON i.id = c.instrument_id
         JOIN users owner ON owner.id = c.owner_id
         WHERE c.issued_by_id = ? AND c.issued_by_role = 'gatc'
         ORDER BY c.issued_at DESC`
      )
      .all(officerId);

    const attachments = db
      .prepare(
        `SELECT at.id, at.application_id, at.file_name, at.mime_type, at.attachment_kind, at.data_url
         FROM attachments at
         JOIN applications a ON a.id = at.application_id
         WHERE (a.assigned_role = 'gatc' AND a.assigned_officer_id = ?)
            OR (a.assigned_officer_id IS NULL AND a.status = 'Submitted' AND a.application_type = 'Calibration & Stamping')`
      )
      .all(officerId);

    const expiringAlerts = db
      .prepare(
        `SELECT i.instrument_code, i.name, i.category, i.valid_until, i.lifecycle_status, i.district
         FROM instruments i
         JOIN certificates c ON c.instrument_id = i.id
         WHERE c.issued_by_id = ? AND i.lifecycle_status IN ('expiring_soon', 'expired')
         ORDER BY i.valid_until ASC`
      )
      .all(officerId);

    res.json({ assignedApplications, certificates, attachments, expiringAlerts });
  });

  router.post('/gatc/applications/:id/schedule', requireAuth, requireRole('gatc'), (req, res) => {
    void handleSchedule(req, res, 'gatc');
  });

  router.post('/gatc/applications/:id/inspect', requireAuth, requireRole('gatc'), (req, res) => {
    void handleInspect(req, res, 'gatc');
  });

  // ==================== ADMIN ROLE ROUTES ====================
  router.get('/admin/overview', requireAuth, requireRole('admin'), (_req: Request, res: Response) => {
    syncValidityStatuses();

    const stakeholders = db
      .prepare(
        `SELECT id, role, name, username, email, phone, organization, license_or_badge_id, jurisdiction, status, created_at
         FROM users
         ORDER BY created_at DESC`
      )
      .all();

    const applications = db
      .prepare(
        `SELECT a.id, a.application_number, a.application_type, a.preferred_date, a.status,
                a.assigned_role, a.assigned_officer_id, a.scheduled_date, a.scheduled_slot, a.fee_amount, a.created_at,
                i.instrument_code, i.name AS instrument_name, i.category, i.district,
                owner.name AS applicant_name,
                officer.name AS assigned_officer_name,
                c.certificate_number
         FROM applications a
         JOIN instruments i ON i.id = a.instrument_id
         JOIN users owner ON owner.id = a.owner_id
         LEFT JOIN users officer ON officer.id = a.assigned_officer_id
         LEFT JOIN certificates c ON c.application_id = a.id
         ORDER BY a.created_at DESC`
      )
      .all();

    const certificates = db
      .prepare(
        `SELECT c.certificate_number, c.issued_by_role, c.issued_at, c.valid_until, c.status,
                i.instrument_code, i.name AS instrument_name, i.category,
                owner.name AS owner_name, officer.name AS issued_by_name
         FROM certificates c
         JOIN instruments i ON i.id = c.instrument_id
         JOIN users owner ON owner.id = c.owner_id
         JOIN users officer ON officer.id = c.issued_by_id
         ORDER BY c.issued_at DESC`
      )
      .all();

    const enforcementSummary = db
      .prepare(`SELECT status, COUNT(*) AS count, COALESCE(SUM(penalty_amount), 0) AS total_penalty FROM enforcement_logs GROUP BY status`)
      .all();

    const auditLogs = db
      .prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 40`)
      .all();

    res.json({ stakeholders, applications, certificates, enforcementSummary, auditLogs });
  });

  router.post('/admin/stakeholders', requireAuth, requireRole('admin'), (req: Request, res: Response) => {
    const adminId = req.auth!.user.id;
    const { role, name, email, username, phone, organization, license_or_badge_id, jurisdiction, password } =
      req.body ?? {};

    if (role !== 'lmo' && role !== 'gatc' && role !== 'user') {
      res.status(400).json({ error: 'Role must be lmo, gatc, or user.' });
      return;
    }
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      !isValidEmailOrUsername(email) ||
      !isValidEmailOrUsername(username) ||
      typeof phone !== 'string' ||
      phone.trim().length < 7 ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      res.status(400).json({ error: 'Valid name, email, username, phone, and password (min 8 chars) required.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();
    const dup = db
      .prepare(`SELECT id FROM users WHERE email = ? OR username = ?`)
      .get(cleanEmail, cleanUsername);
    if (dup) {
      res.status(409).json({ error: 'Email or username already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const ins = db
      .prepare(
        `INSERT INTO users (role, name, username, email, phone, organization, license_or_badge_id, jurisdiction, address, password_hash, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, 'active', ?)`
      )
      .run(
        role,
        name.trim(),
        cleanUsername,
        cleanEmail,
        phone.trim(),
        typeof organization === 'string' ? organization.trim() : '',
        typeof license_or_badge_id === 'string' ? license_or_badge_id.trim() : '',
        typeof jurisdiction === 'string' ? jurisdiction.trim() : '',
        hashPassword(password),
        now
      );

    writeAuditLog(adminId, 'admin', 'PROVISION_STAKEHOLDER', `user:${ins.lastInsertRowid}`, `Created active ${role.toUpperCase()}`);
    res.status(201).json({ id: Number(ins.lastInsertRowid) });
  });

  router.patch('/admin/stakeholders/:id/status', requireAuth, requireRole('admin'), (req: Request, res: Response) => {
    const adminId = req.auth!.user.id;
    const targetId = Number(req.params.id);
    const { status } = req.body ?? {};
    if (status !== 'active' && status !== 'suspended' && status !== 'pending_approval') {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    if (targetId === adminId) {
      res.status(400).json({ error: 'Cannot modify your own administrator status.' });
      return;
    }

    db.prepare(`UPDATE users SET status = ? WHERE id = ?`).run(status, targetId);
    writeAuditLog(adminId, 'admin', 'UPDATE_STAKEHOLDER_STATUS', `user:${targetId}`, `Set status to ${status}`);
    res.json({ ok: true });
  });

  router.post('/admin/applications/:id/allocate', requireAuth, requireRole('admin'), (req: Request, res: Response) => {
    const adminId = req.auth!.user.id;
    const appId = Number(req.params.id);
    const { assigned_role, assigned_officer_id, scheduled_date, scheduled_slot } = req.body ?? {};

    if ((assigned_role !== 'lmo' && assigned_role !== 'gatc') || !scheduled_date || !scheduled_slot) {
      res.status(400).json({ error: 'Assigned role (lmo/gatc), officer, date, and slot are required.' });
      return;
    }

    const officer = db
      .prepare(`SELECT id, name, role, status FROM users WHERE id = ? AND role = ? AND status = 'active'`)
      .get(Number(assigned_officer_id), assigned_role) as
      | { id: number; name: string; role: string; status: string }
      | undefined;

    if (!officer) {
      res.status(404).json({ error: 'Active officer not found for selected role.' });
      return;
    }

    const app = db
      .prepare(`SELECT id, owner_id, instrument_id, application_number FROM applications WHERE id = ?`)
      .get(appId) as { id: number; owner_id: number; instrument_id: number; application_number: string } | undefined;

    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE applications
       SET assigned_role = ?, assigned_officer_id = ?, scheduled_date = ?, scheduled_slot = ?, status = 'Scheduled', updated_at = ?
       WHERE id = ?`
    ).run(assigned_role, officer.id, String(scheduled_date).trim(), String(scheduled_slot).trim(), now, appId);

    createAlert(
      app.owner_id,
      app.instrument_id,
      'schedule_update',
      `Application Allocated & Scheduled (${app.application_number})`,
      `Allocated to ${officer.name} (${assigned_role.toUpperCase()}) for ${String(scheduled_date).trim()} (${String(scheduled_slot).trim()}).`
    );
    writeAuditLog(
      adminId,
      'admin',
      'ALLOCATE_APPLICATION',
      app.application_number,
      `Assigned to ${officer.name} (${assigned_role.toUpperCase()})`
    );
    res.json({ ok: true });
  });

  router.post('/admin/run-expiry-scan', requireAuth, requireRole('admin'), (req: Request, res: Response) => {
    syncValidityStatuses();
    writeAuditLog(req.auth!.user.id, 'admin', 'EXPIRY_SCAN', 'instruments', 'Ran automated validity expiry scan');
    res.json({ ok: true });
  });

  // ==================== PUBLIC TRACKING & QR VERIFICATION ====================
  router.get('/public/track/:appNumber', (req: Request, res: Response) => {
    const appNumber = req.params.appNumber.trim().toUpperCase();
    const row = db
      .prepare(
        `SELECT a.application_number, a.application_type, a.status, a.preferred_date,
                a.scheduled_date, a.scheduled_slot, a.assigned_role, a.created_at, a.updated_at,
                i.instrument_code, i.name AS instrument_name, i.category, i.district,
                officer.name AS assigned_officer_name,
                c.certificate_number, c.valid_until AS cert_valid_until
         FROM applications a
         JOIN instruments i ON i.id = a.instrument_id
         LEFT JOIN users officer ON officer.id = a.assigned_officer_id
         LEFT JOIN certificates c ON c.application_id = a.id
         WHERE UPPER(a.application_number) = ?`
      )
      .get(appNumber);

    if (!row) {
      res.status(404).json({ error: `No application found matching ${appNumber}.` });
      return;
    }
    res.json({ application: row });
  });

  router.get('/public/verify/:certNumber', (req: Request, res: Response) => {
    syncValidityStatuses();
    const certNumber = req.params.certNumber.trim().toUpperCase();
    const row = db
      .prepare(
        `SELECT c.certificate_number, c.issued_by_role, c.issued_at, c.valid_until,
                c.verification_hash, c.qr_data_url, c.status,
                i.instrument_code, i.name AS instrument_name, i.category, i.make, i.model,
                i.serial_number, i.capacity, i.accuracy_class, i.district,
                owner.organization AS owner_org, owner.name AS owner_name,
                officer.name AS issued_by_name, officer.organization AS issued_by_org,
                officer.license_or_badge_id AS officer_badge
         FROM certificates c
         JOIN instruments i ON i.id = c.instrument_id
         JOIN users owner ON owner.id = c.owner_id
         JOIN users officer ON officer.id = c.issued_by_id
         WHERE UPPER(c.certificate_number) = ?`
      )
      .get(certNumber);

    if (!row) {
      res.status(404).json({ error: `Certificate ${certNumber} could not be verified in the registry.` });
      return;
    }
    res.json({ certificate: row });
  });

  router.get('/public/certificates', (req: Request, res: Response) => {
    syncValidityStatuses();
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const like = `%${q}%`;
    const rows = db
      .prepare(
        `SELECT c.certificate_number, c.issued_at, c.valid_until, c.status, c.issued_by_role,
                i.instrument_code, i.name AS instrument_name, i.category, i.district
         FROM certificates c
         JOIN instruments i ON i.id = c.instrument_id
         WHERE c.certificate_number LIKE ? OR i.instrument_code LIKE ? OR i.name LIKE ?
         ORDER BY c.issued_at DESC
         LIMIT 25`
      )
      .all(like, like, like);
    res.json({ certificates: rows });
  });

  return router;
}

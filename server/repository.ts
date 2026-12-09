import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import type {
  AdminSettings,
  CommercialPlan,
  EssayRecord,
  SchoolWorkProject,
  SeminarProject,
  TutorHistoryEntry,
  UserAccount,
  VoucherCode,
} from '../src/shared/types.ts';

export interface StoredUserRecord extends UserAccount {
  passwordHash: string;
}

export interface DatabaseSnapshot {
  adminPasswordHash: string | null;
  users: StoredUserRecord[];
  plans: CommercialPlan[];
  vouchers: VoucherCode[];
  settings: AdminSettings;
  essays: EssayRecord[];
  works: SchoolWorkProject[];
  seminars: SeminarProject[];
  tutorHistory: TutorHistoryEntry[];
}

export interface IRepository {
  readonly driverName: 'json' | 'mysql';
  init(): Promise<void>;

  getAdminPasswordHash(): Promise<string | null>;
  setAdminPasswordHash(hash: string): Promise<void>;

  listUsers(): Promise<StoredUserRecord[]>;
  getUserById(id: string): Promise<StoredUserRecord | null>;
  getUserByEmail(email: string): Promise<StoredUserRecord | null>;
  createUser(user: StoredUserRecord): Promise<StoredUserRecord>;
  updateUser(id: string, patch: Partial<StoredUserRecord>): Promise<StoredUserRecord | null>;
  listMinorStudentsByGuardian(guardianEmail: string): Promise<StoredUserRecord[]>;

  listPlans(): Promise<CommercialPlan[]>;
  getPlanById(id: string): Promise<CommercialPlan | null>;
  upsertPlan(plan: CommercialPlan): Promise<CommercialPlan>;

  listVouchers(): Promise<VoucherCode[]>;
  getVoucherByCode(code: string): Promise<VoucherCode | null>;
  createVoucher(voucher: VoucherCode): Promise<VoucherCode>;
  incrementVoucherUse(id: string): Promise<void>;
  deleteVoucher(id: string): Promise<boolean>;

  getSettings(): Promise<AdminSettings>;
  updateSettings(patch: Partial<AdminSettings>): Promise<AdminSettings>;

  listEssaysByUser(userId: string): Promise<EssayRecord[]>;
  saveEssay(essay: EssayRecord): Promise<EssayRecord>;
  deleteEssay(id: string, userId: string): Promise<boolean>;

  listWorksByUser(userId: string): Promise<SchoolWorkProject[]>;
  saveWork(work: SchoolWorkProject): Promise<SchoolWorkProject>;
  deleteWork(id: string, userId: string): Promise<boolean>;

  listSeminarsByUser(userId: string): Promise<SeminarProject[]>;
  saveSeminar(seminar: SeminarProject): Promise<SeminarProject>;
  deleteSeminar(id: string, userId: string): Promise<boolean>;

  listTutorHistoryByUser(userId: string): Promise<TutorHistoryEntry[]>;
  addTutorHistory(entry: TutorHistoryEntry): Promise<TutorHistoryEntry>;
}

export function createInitialSnapshot(): DatabaseSnapshot {
  const now = new Date().toISOString();
  return {
    adminPasswordHash: null,
    users: [],
    plans: [
      {
        id: 'plan-free',
        name: 'Acesso Experimental',
        audience: 'Para conhecer a plataforma',
        priceCents: 0,
        billingLabel: 'Gratuito',
        quotaCredits: 3,
        description: 'Inclui 3 créditos de IA para testar correção de redação ou orientação de trabalhos, além de exportação ABNT ilimitada.',
        features: [
          '3 correções ou orientações com IA',
          'Exportação PDF (A4) e DOCX sem limites',
          'Modo Tutor Guiado e banco de temas ENEM',
        ],
        active: true,
      },
      {
        id: 'plan-10-enem',
        name: 'Pacote 10 Redações ENEM',
        audience: 'Para treino focado no ENEM e vestibulares',
        priceCents: 1990,
        billingLabel: 'R$ 19,90/mês',
        quotaCredits: 10,
        description: 'Ideal para quem escreve redações semanais com correção detalhada nas 5 competências e acompanhamento pelo responsável.',
        features: [
          '10 correções detalhadas nas 5 competências',
          'Assistência em trabalhos escolares e seminários',
          'Painel de acompanhamento do responsável (LGPD)',
        ],
        active: true,
      },
      {
        id: 'plan-anual',
        name: 'Plano Anual SILA Completo',
        audience: 'Para o ano letivo completo (Médio, ENEM & Técnico)',
        priceCents: 14900,
        billingLabel: 'R$ 149,00/ano',
        quotaCredits: 150,
        description: 'Cobertura anual para redações ENEM, relatórios de estágio técnico, feiras de ciências e preparação de seminários.',
        features: [
          '150 créditos de IA ao longo do ano',
          'Exportação ABNT simplificada ilimitada em PDF e DOCX',
          'Suporte prioritário via WhatsApp e Modo Tutor travável',
        ],
        active: true,
      },
    ],
    vouchers: [
      {
        id: 'voucher-boasvindas',
        code: 'ALFA10ENEM',
        planId: 'plan-10-enem',
        quotaBonus: 10,
        maxUses: 100,
        usedCount: 0,
        active: true,
        createdAt: now,
      },
    ],
    settings: {
      whatsappNumber: '5511999990000',
      pixKey: 'financeiro@letraalfa.com.br',
      pixReceiverName: 'Letra Alfa Educação (SILA)',
      externalPaymentUrl: 'https://www.mercadopago.com.br',
      externalPaymentLabel: 'Pagar via Mercado Pago / Asaas',
      supportNote: 'Após o pagamento via PIX ou link externo, envie o comprovante no WhatsApp para liberação imediata do voucher.',
    },
    essays: [],
    works: [],
    seminars: [],
    tutorHistory: [],
  };
}

export class JsonFileRepository implements IRepository {
  readonly driverName = 'json' as const;
  private readonly filePath: string;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(customPath?: string) {
    this.filePath = customPath ?? path.resolve(process.cwd(), 'data', 'sila_alfa_db.json');
  }

  async init(): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      const initial = createInitialSnapshot();
      await fs.writeFile(this.filePath, JSON.stringify(initial, null, 2), 'utf8');
    }
  }

  private async readSnapshot(): Promise<DatabaseSnapshot> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSnapshot>;
      const fallback = createInitialSnapshot();
      return {
        adminPasswordHash: parsed.adminPasswordHash ?? null,
        users: Array.isArray(parsed.users) ? parsed.users : [],
        plans: Array.isArray(parsed.plans) && parsed.plans.length > 0 ? parsed.plans : fallback.plans,
        vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : fallback.vouchers,
        settings: parsed.settings ? { ...fallback.settings, ...parsed.settings } : fallback.settings,
        essays: Array.isArray(parsed.essays) ? parsed.essays : [],
        works: Array.isArray(parsed.works) ? parsed.works : [],
        seminars: Array.isArray(parsed.seminars) ? parsed.seminars : [],
        tutorHistory: Array.isArray(parsed.tutorHistory) ? parsed.tutorHistory : [],
      };
    } catch {
      const initial = createInitialSnapshot();
      await fs.writeFile(this.filePath, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
  }

  private async mutate<T>(fn: (db: DatabaseSnapshot) => T | Promise<T>): Promise<T> {
    let result!: T;
    this.writeChain = this.writeChain.then(async () => {
      const db = await this.readSnapshot();
      result = await fn(db);
      const tmpPath = `${this.filePath}.tmp`;
      await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
      await fs.rename(tmpPath, this.filePath);
    });
    await this.writeChain;
    return result;
  }

  async getAdminPasswordHash(): Promise<string | null> {
    const db = await this.readSnapshot();
    return db.adminPasswordHash;
  }

  async setAdminPasswordHash(hash: string): Promise<void> {
    await this.mutate((db) => {
      db.adminPasswordHash = hash;
    });
  }

  async listUsers(): Promise<StoredUserRecord[]> {
    const db = await this.readSnapshot();
    return db.users;
  }

  async getUserById(id: string): Promise<StoredUserRecord | null> {
    const db = await this.readSnapshot();
    return db.users.find((u) => u.id === id) ?? null;
  }

  async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const normalized = email.trim().toLowerCase();
    const db = await this.readSnapshot();
    return db.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  }

  async createUser(user: StoredUserRecord): Promise<StoredUserRecord> {
    return this.mutate((db) => {
      db.users.push(user);
      return user;
    });
  }

  async updateUser(id: string, patch: Partial<StoredUserRecord>): Promise<StoredUserRecord | null> {
    return this.mutate((db) => {
      const idx = db.users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      db.users[idx] = { ...db.users[idx], ...patch };
      return db.users[idx];
    });
  }

  async listMinorStudentsByGuardian(guardianEmail: string): Promise<StoredUserRecord[]> {
    const normalized = guardianEmail.trim().toLowerCase();
    const db = await this.readSnapshot();
    return db.users.filter(
      (u) => u.role === 'student' && (u.guardianEmail ?? '').trim().toLowerCase() === normalized
    );
  }

  async listPlans(): Promise<CommercialPlan[]> {
    const db = await this.readSnapshot();
    return db.plans;
  }

  async getPlanById(id: string): Promise<CommercialPlan | null> {
    const db = await this.readSnapshot();
    return db.plans.find((p) => p.id === id) ?? null;
  }

  async upsertPlan(plan: CommercialPlan): Promise<CommercialPlan> {
    return this.mutate((db) => {
      const idx = db.plans.findIndex((p) => p.id === plan.id);
      if (idx === -1) {
        db.plans.push(plan);
      } else {
        db.plans[idx] = plan;
      }
      return plan;
    });
  }

  async listVouchers(): Promise<VoucherCode[]> {
    const db = await this.readSnapshot();
    return db.vouchers;
  }

  async getVoucherByCode(code: string): Promise<VoucherCode | null> {
    const normalized = code.trim().toUpperCase();
    const db = await this.readSnapshot();
    return db.vouchers.find((v) => v.code.toUpperCase() === normalized) ?? null;
  }

  async createVoucher(voucher: VoucherCode): Promise<VoucherCode> {
    return this.mutate((db) => {
      db.vouchers.unshift(voucher);
      return voucher;
    });
  }

  async incrementVoucherUse(id: string): Promise<void> {
    await this.mutate((db) => {
      const v = db.vouchers.find((item) => item.id === id);
      if (v) {
        v.usedCount += 1;
      }
    });
  }

  async deleteVoucher(id: string): Promise<boolean> {
    return this.mutate((db) => {
      const before = db.vouchers.length;
      db.vouchers = db.vouchers.filter((v) => v.id !== id);
      return db.vouchers.length < before;
    });
  }

  async getSettings(): Promise<AdminSettings> {
    const db = await this.readSnapshot();
    return db.settings;
  }

  async updateSettings(patch: Partial<AdminSettings>): Promise<AdminSettings> {
    return this.mutate((db) => {
      db.settings = { ...db.settings, ...patch };
      return db.settings;
    });
  }

  async listEssaysByUser(userId: string): Promise<EssayRecord[]> {
    const db = await this.readSnapshot();
    return db.essays
      .filter((e) => e.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async saveEssay(essay: EssayRecord): Promise<EssayRecord> {
    return this.mutate((db) => {
      const idx = db.essays.findIndex((e) => e.id === essay.id && e.userId === essay.userId);
      if (idx === -1) {
        db.essays.unshift(essay);
      } else {
        db.essays[idx] = essay;
      }
      return essay;
    });
  }

  async deleteEssay(id: string, userId: string): Promise<boolean> {
    return this.mutate((db) => {
      const before = db.essays.length;
      db.essays = db.essays.filter((e) => !(e.id === id && e.userId === userId));
      return db.essays.length < before;
    });
  }

  async listWorksByUser(userId: string): Promise<SchoolWorkProject[]> {
    const db = await this.readSnapshot();
    return db.works
      .filter((w) => w.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async saveWork(work: SchoolWorkProject): Promise<SchoolWorkProject> {
    return this.mutate((db) => {
      const idx = db.works.findIndex((w) => w.id === work.id && w.userId === work.userId);
      if (idx === -1) {
        db.works.unshift(work);
      } else {
        db.works[idx] = work;
      }
      return work;
    });
  }

  async deleteWork(id: string, userId: string): Promise<boolean> {
    return this.mutate((db) => {
      const before = db.works.length;
      db.works = db.works.filter((w) => !(w.id === id && w.userId === userId));
      return db.works.length < before;
    });
  }

  async listSeminarsByUser(userId: string): Promise<SeminarProject[]> {
    const db = await this.readSnapshot();
    return db.seminars
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async saveSeminar(seminar: SeminarProject): Promise<SeminarProject> {
    return this.mutate((db) => {
      const idx = db.seminars.findIndex((s) => s.id === seminar.id && s.userId === seminar.userId);
      if (idx === -1) {
        db.seminars.unshift(seminar);
      } else {
        db.seminars[idx] = seminar;
      }
      return seminar;
    });
  }

  async deleteSeminar(id: string, userId: string): Promise<boolean> {
    return this.mutate((db) => {
      const before = db.seminars.length;
      db.seminars = db.seminars.filter((s) => !(s.id === id && s.userId === userId));
      return db.seminars.length < before;
    });
  }

  async listTutorHistoryByUser(userId: string): Promise<TutorHistoryEntry[]> {
    const db = await this.readSnapshot();
    return db.tutorHistory
      .filter((h) => h.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async addTutorHistory(entry: TutorHistoryEntry): Promise<TutorHistoryEntry> {
    return this.mutate((db) => {
      db.tutorHistory.unshift(entry);
      return entry;
    });
  }
}

/**
 * Driver MySQL preparado para unificação com o banco do ecossistema SILA em produção.
 * Ativado via DB_DRIVER=mysql e variáveis MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE.
 */
export class MysqlRepository implements IRepository {
  readonly driverName = 'mysql' as const;
  private pool: mysql.Pool;

  constructor() {
    this.pool = mysql.createPool({
      host: process.env.MYSQL_HOST || 'localhost',
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'sila_letra_alfa',
      waitForConnections: true,
      connectionLimit: 10,
      namedPlaceholders: false,
    });
  }

  async init(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS sila_kv_store (
        doc_key VARCHAR(120) PRIMARY KEY,
        payload JSON NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS sila_alfa_users (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(180) NOT NULL,
        email VARCHAR(190) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(32) NOT NULL,
        study_track VARCHAR(100) NULL,
        is_minor TINYINT(1) NOT NULL DEFAULT 0,
        guardian_email VARCHAR(190) NULL,
        guardian_approved TINYINT(1) NOT NULL DEFAULT 1,
        tutor_mode_enabled TINYINT(1) NOT NULL DEFAULT 1,
        tutor_locked_by_parent TINYINT(1) NOT NULL DEFAULT 0,
        plan_id VARCHAR(64) NOT NULL,
        quota_remaining INT NOT NULL DEFAULT 3,
        quota_used INT NOT NULL DEFAULT 0,
        created_at VARCHAR(40) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS sila_alfa_documents (
        id VARCHAR(64) PRIMARY KEY,
        user_id VARCHAR(64) NOT NULL,
        doc_type VARCHAR(32) NOT NULL,
        payload JSON NOT NULL,
        updated_at VARCHAR(40) NOT NULL,
        INDEX idx_user_type (user_id, doc_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    const seed = createInitialSnapshot();
    const [planRows] = await this.pool.query<mysql.RowDataPacket[]>(
      'SELECT doc_key FROM sila_kv_store WHERE doc_key = ?',
      ['plans']
    );
    if (planRows.length === 0) {
      await this.pool.query('INSERT INTO sila_kv_store (doc_key, payload) VALUES (?, ?)', [
        'plans',
        JSON.stringify(seed.plans),
      ]);
      await this.pool.query('INSERT INTO sila_kv_store (doc_key, payload) VALUES (?, ?)', [
        'vouchers',
        JSON.stringify(seed.vouchers),
      ]);
      await this.pool.query('INSERT INTO sila_kv_store (doc_key, payload) VALUES (?, ?)', [
        'settings',
        JSON.stringify(seed.settings),
      ]);
    }
  }

  private async getKv<T>(key: string, fallback: T): Promise<T> {
    const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
      'SELECT payload FROM sila_kv_store WHERE doc_key = ?',
      [key]
    );
    if (rows.length === 0) return fallback;
    const raw = rows[0].payload;
    return (typeof raw === 'string' ? JSON.parse(raw) : raw) as T;
  }

  private async setKv<T>(key: string, value: T): Promise<void> {
    await this.pool.query(
      'INSERT INTO sila_kv_store (doc_key, payload) VALUES (?, ?) ON DUPLICATE KEY UPDATE payload = VALUES(payload)',
      [key, JSON.stringify(value)]
    );
  }

  private mapUserRow(row: mysql.RowDataPacket): StoredUserRecord {
    return {
      id: String(row.id),
      name: String(row.name),
      email: String(row.email),
      passwordHash: String(row.password_hash),
      role: row.role,
      studyTrack: row.study_track ?? undefined,
      isMinor: Boolean(row.is_minor),
      guardianEmail: row.guardian_email ?? undefined,
      guardianApproved: Boolean(row.guardian_approved),
      tutorModeEnabled: Boolean(row.tutor_mode_enabled),
      tutorLockedByParent: Boolean(row.tutor_locked_by_parent),
      planId: String(row.plan_id),
      quotaRemaining: Number(row.quota_remaining),
      quotaUsed: Number(row.quota_used),
      createdAt: String(row.created_at),
    };
  }

  async getAdminPasswordHash(): Promise<string | null> {
    const data = await this.getKv<{ hash: string | null }>('admin_auth', { hash: null });
    return data.hash;
  }

  async setAdminPasswordHash(hash: string): Promise<void> {
    await this.setKv('admin_auth', { hash });
  }

  async listUsers(): Promise<StoredUserRecord[]> {
    const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
      'SELECT * FROM sila_alfa_users ORDER BY created_at DESC'
    );
    return rows.map((r) => this.mapUserRow(r));
  }

  async getUserById(id: string): Promise<StoredUserRecord | null> {
    const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
      'SELECT * FROM sila_alfa_users WHERE id = ? LIMIT 1',
      [id]
    );
    return rows.length > 0 ? this.mapUserRow(rows[0]) : null;
  }

  async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
      'SELECT * FROM sila_alfa_users WHERE LOWER(email) = LOWER(?) LIMIT 1',
      [email.trim()]
    );
    return rows.length > 0 ? this.mapUserRow(rows[0]) : null;
  }

  async createUser(user: StoredUserRecord): Promise<StoredUserRecord> {
    await this.pool.query(
      `INSERT INTO sila_alfa_users
      (id, name, email, password_hash, role, study_track, is_minor, guardian_email, guardian_approved, tutor_mode_enabled, tutor_locked_by_parent, plan_id, quota_remaining, quota_used, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        user.name,
        user.email,
        user.passwordHash,
        user.role,
        user.studyTrack ?? null,
        user.isMinor ? 1 : 0,
        user.guardianEmail ?? null,
        user.guardianApproved ? 1 : 0,
        user.tutorModeEnabled ? 1 : 0,
        user.tutorLockedByParent ? 1 : 0,
        user.planId,
        user.quotaRemaining,
        user.quotaUsed,
        user.createdAt,
      ]
    );
    return user;
  }

  async updateUser(id: string, patch: Partial<StoredUserRecord>): Promise<StoredUserRecord | null> {
    const existing = await this.getUserById(id);
    if (!existing) return null;
    const updated = { ...existing, ...patch };
    await this.pool.query(
      `UPDATE sila_alfa_users SET
        name = ?, role = ?, study_track = ?, is_minor = ?, guardian_email = ?,
        guardian_approved = ?, tutor_mode_enabled = ?, tutor_locked_by_parent = ?,
        plan_id = ?, quota_remaining = ?, quota_used = ?
      WHERE id = ?`,
      [
        updated.name,
        updated.role,
        updated.studyTrack ?? null,
        updated.isMinor ? 1 : 0,
        updated.guardianEmail ?? null,
        updated.guardianApproved ? 1 : 0,
        updated.tutorModeEnabled ? 1 : 0,
        updated.tutorLockedByParent ? 1 : 0,
        updated.planId,
        updated.quotaRemaining,
        updated.quotaUsed,
        id,
      ]
    );
    return updated;
  }

  async listMinorStudentsByGuardian(guardianEmail: string): Promise<StoredUserRecord[]> {
    const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
      'SELECT * FROM sila_alfa_users WHERE role = ? AND LOWER(guardian_email) = LOWER(?)',
      ['student', guardianEmail.trim()]
    );
    return rows.map((r) => this.mapUserRow(r));
  }

  async listPlans(): Promise<CommercialPlan[]> {
    return this.getKv('plans', createInitialSnapshot().plans);
  }

  async getPlanById(id: string): Promise<CommercialPlan | null> {
    const plans = await this.listPlans();
    return plans.find((p) => p.id === id) ?? null;
  }

  async upsertPlan(plan: CommercialPlan): Promise<CommercialPlan> {
    const plans = await this.listPlans();
    const idx = plans.findIndex((p) => p.id === plan.id);
    if (idx === -1) plans.push(plan);
    else plans[idx] = plan;
    await this.setKv('plans', plans);
    return plan;
  }

  async listVouchers(): Promise<VoucherCode[]> {
    return this.getKv('vouchers', createInitialSnapshot().vouchers);
  }

  async getVoucherByCode(code: string): Promise<VoucherCode | null> {
    const vouchers = await this.listVouchers();
    return vouchers.find((v) => v.code.toUpperCase() === code.trim().toUpperCase()) ?? null;
  }

  async createVoucher(voucher: VoucherCode): Promise<VoucherCode> {
    const vouchers = await this.listVouchers();
    vouchers.unshift(voucher);
    await this.setKv('vouchers', vouchers);
    return voucher;
  }

  async incrementVoucherUse(id: string): Promise<void> {
    const vouchers = await this.listVouchers();
    const target = vouchers.find((v) => v.id === id);
    if (target) {
      target.usedCount += 1;
      await this.setKv('vouchers', vouchers);
    }
  }

  async deleteVoucher(id: string): Promise<boolean> {
    const vouchers = await this.listVouchers();
    const filtered = vouchers.filter((v) => v.id !== id);
    await this.setKv('vouchers', filtered);
    return filtered.length < vouchers.length;
  }

  async getSettings(): Promise<AdminSettings> {
    return this.getKv('settings', createInitialSnapshot().settings);
  }

  async updateSettings(patch: Partial<AdminSettings>): Promise<AdminSettings> {
    const current = await this.getSettings();
    const next = { ...current, ...patch };
    await this.setKv('settings', next);
    return next;
  }

  private async listDocs<T>(userId: string, docType: string): Promise<T[]> {
    const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
      'SELECT payload FROM sila_alfa_documents WHERE user_id = ? AND doc_type = ? ORDER BY updated_at DESC',
      [userId, docType]
    );
    return rows.map((r) => (typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload) as T);
  }

  private async saveDoc<T extends { id: string; userId: string }>(
    docType: string,
    doc: T,
    updatedAt: string
  ): Promise<T> {
    await this.pool.query(
      'INSERT INTO sila_alfa_documents (id, user_id, doc_type, payload, updated_at) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = VALUES(updated_at)',
      [doc.id, doc.userId, docType, JSON.stringify(doc), updatedAt]
    );
    return doc;
  }

  private async deleteDoc(id: string, userId: string, docType: string): Promise<boolean> {
    const [res] = await this.pool.query<mysql.ResultSetHeader>(
      'DELETE FROM sila_alfa_documents WHERE id = ? AND user_id = ? AND doc_type = ?',
      [id, userId, docType]
    );
    return res.affectedRows > 0;
  }

  async listEssaysByUser(userId: string): Promise<EssayRecord[]> {
    return this.listDocs<EssayRecord>(userId, 'essay');
  }

  async saveEssay(essay: EssayRecord): Promise<EssayRecord> {
    return this.saveDoc('essay', essay, essay.updatedAt);
  }

  async deleteEssay(id: string, userId: string): Promise<boolean> {
    return this.deleteDoc(id, userId, 'essay');
  }

  async listWorksByUser(userId: string): Promise<SchoolWorkProject[]> {
    return this.listDocs<SchoolWorkProject>(userId, 'work');
  }

  async saveWork(work: SchoolWorkProject): Promise<SchoolWorkProject> {
    return this.saveDoc('work', work, work.updatedAt);
  }

  async deleteWork(id: string, userId: string): Promise<boolean> {
    return this.deleteDoc(id, userId, 'work');
  }

  async listSeminarsByUser(userId: string): Promise<SeminarProject[]> {
    return this.listDocs<SeminarProject>(userId, 'seminar');
  }

  async saveSeminar(seminar: SeminarProject): Promise<SeminarProject> {
    return this.saveDoc('seminar', seminar, seminar.createdAt);
  }

  async deleteSeminar(id: string, userId: string): Promise<boolean> {
    return this.deleteDoc(id, userId, 'seminar');
  }

  async listTutorHistoryByUser(userId: string): Promise<TutorHistoryEntry[]> {
    return this.listDocs<TutorHistoryEntry>(userId, 'tutor');
  }

  async addTutorHistory(entry: TutorHistoryEntry): Promise<TutorHistoryEntry> {
    return this.saveDoc('tutor', entry, entry.createdAt);
  }
}

export async function createRepository(): Promise<IRepository> {
  const driver = (process.env.DB_DRIVER || 'json').trim().toLowerCase();
  if (driver === 'mysql') {
    const mysqlHost = process.env.MYSQL_HOST?.trim();
    if (!mysqlHost) {
      console.warn(
        '[SILA] DB_DRIVER=mysql definido sem MYSQL_HOST. Usando driver json local para manter o aplicativo ativo.'
      );
    } else {
      try {
        const mysqlRepo = new MysqlRepository();
        await mysqlRepo.init();
        return mysqlRepo;
      } catch (err) {
        console.warn(
          `[SILA] Não foi possível conectar ao MySQL (${err instanceof Error ? err.message : String(err)}). Alternando para driver json local.`
        );
      }
    }
  }

  const jsonRepo = new JsonFileRepository();
  await jsonRepo.init();
  return jsonRepo;
}

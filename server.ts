import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import type {
  AdminSettings,
  CommercialPlan,
  EssayRecord,
  SchoolWorkProject,
  SeminarProject,
  StudyTrack,
  UserAccount,
  UserRole,
} from './src/shared/types.ts';
import type { AuthenticatedRequest } from './server/auth.ts';
import {
  hashPassword,
  requireAuth,
  requireRole,
  signAuthToken,
  timingSafeEqualString,
  verifyPassword,
} from './server/auth.ts';
import {
  assistEssayTutorWithGemini,
  assistWorkSectionWithGemini,
  correctEnemEssayWithGemini,
  generateSeminarWithGemini,
} from './server/geminiService.ts';
import type { StoredUserRecord } from './server/repository.ts';
import { createRepository } from './server/repository.ts';
import { analyzeEssayMetrics } from './src/utils/essayMetrics.ts';

function getAdminEmail(): string {
  return process.env.ADMIN_EMAIL?.trim() || 'admin@letraalfa.sila';
}

function getAdminBootstrapPasscode(): string {
  return (
    process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim() ||
    process.env.ADMIN_PASSCODE?.trim() ||
    ''
  );
}

function toPublicUser(user: StoredUserRecord): UserAccount {
  const { passwordHash: _ignored, ...rest } = user;
  return rest;
}

async function bootstrapServer() {
  const repo = await createRepository();
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '2mb' }));

  // Health & public catalog
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, driver: repo.driverName });
  });

  app.get('/api/public/config', async (_req, res) => {
    try {
      const [plans, settings] = await Promise.all([repo.listPlans(), repo.getSettings()]);
      res.json({
        plans: plans.filter((p) => p.active),
        paymentSettings: settings,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao carregar configurações.' });
    }
  });

  // Auth status for admin first-run claim or env passcode
  app.get('/api/auth/admin-status', async (_req, res) => {
    try {
      const envPass = getAdminBootstrapPasscode();
      const storedHash = await repo.getAdminPasswordHash();
      res.json({
        envConfigured: Boolean(envPass),
        needsClaim: !envPass && !storedHash,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao verificar status admin.' });
    }
  });

  // Student & Parent registration (with LGPD Art. 14 minor protection)
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password, role, studyTrack, isMinor, guardianEmail } = req.body as {
        name?: string;
        email?: string;
        password?: string;
        role?: UserRole;
        studyTrack?: StudyTrack;
        isMinor?: boolean;
        guardianEmail?: string;
      };

      if (!name || name.trim().length < 2) {
        res.status(400).json({ error: 'Informe seu nome completo (mínimo 2 caracteres).' });
        return;
      }
      if (!email || !email.includes('@')) {
        res.status(400).json({ error: 'Informe um e-mail válido.' });
        return;
      }
      if (!password || password.length < 6) {
        res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
        return;
      }
      const targetRole: UserRole = role === 'parent' ? 'parent' : 'student';

      if (targetRole === 'student' && Boolean(isMinor)) {
        if (!guardianEmail || !guardianEmail.includes('@')) {
          res.status(400).json({
            error: 'Para menores de 18 anos (LGPD Art. 14), o e-mail do responsável legal é obrigatório.',
          });
          return;
        }
        if (guardianEmail.trim().toLowerCase() === email.trim().toLowerCase()) {
          res.status(400).json({
            error: 'O e-mail do responsável legal deve ser diferente do e-mail do estudante.',
          });
          return;
        }
      }

      const existing = await repo.getUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail.' });
        return;
      }

      const freePlan = await repo.getPlanById('plan-free');
      const now = new Date().toISOString();
      const newUser: StoredUserRecord = {
        id: `usr-${crypto.randomUUID()}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash: hashPassword(password),
        role: targetRole,
        studyTrack: targetRole === 'student' ? studyTrack || '3º Ano EM / Pré-Vestibular' : undefined,
        isMinor: targetRole === 'student' ? Boolean(isMinor) : false,
        guardianEmail:
          targetRole === 'student' && isMinor ? guardianEmail?.trim().toLowerCase() : undefined,
        guardianApproved: targetRole === 'student' ? !isMinor : true,
        tutorModeEnabled: true,
        tutorLockedByParent: false,
        planId: 'plan-free',
        quotaRemaining: targetRole === 'student' ? freePlan?.quotaCredits ?? 3 : 0,
        quotaUsed: 0,
        createdAt: now,
      };

      await repo.createUser(newUser);
      const token = signAuthToken({
        sub: newUser.id,
        role: newUser.role,
        email: newUser.email,
      });

      res.status(201).json({ token, user: toPublicUser(newUser) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao criar conta.' });
    }
  });

  // Student & Parent login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body as { email?: string; password?: string };
      if (!email || !password) {
        res.status(400).json({ error: 'Informe e-mail e senha para entrar.' });
        return;
      }
      const user = await repo.getUserByEmail(email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({ error: 'E-mail ou senha incorretos.' });
        return;
      }
      const token = signAuthToken({
        sub: user.id,
        role: user.role,
        email: user.email,
      });
      res.json({ token, user: toPublicUser(user) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao autenticar.' });
    }
  });

  // One-time Admin Claim (only if ADMIN_BOOTSTRAP_PASSCODE env is unset and no admin hash claimed yet)
  app.post('/api/auth/admin-claim', async (req, res) => {
    try {
      const envPass = getAdminBootstrapPasscode();
      if (envPass) {
        res.status(403).json({ error: 'A senha de administrador já está definida nas variáveis de ambiente.' });
        return;
      }
      const existingHash = await repo.getAdminPasswordHash();
      if (existingHash) {
        res.status(403).json({ error: 'A conta de administrador já foi configurada anteriormente.' });
        return;
      }
      const { password } = req.body as { password?: string };
      if (!password || password.length < 6) {
        res.status(400).json({ error: 'Defina uma senha de administrador com pelo menos 6 caracteres.' });
        return;
      }
      await repo.setAdminPasswordHash(hashPassword(password));
      const adminEmail = getAdminEmail();
      const token = signAuthToken({
        sub: 'admin-root',
        role: 'admin',
        email: adminEmail,
      });
      res.status(201).json({
        token,
        user: {
          id: 'admin-root',
          name: 'Administrador SILA / Letra Alfa',
          email: adminEmail,
          role: 'admin',
          isMinor: false,
          guardianApproved: true,
          tutorModeEnabled: false,
          tutorLockedByParent: false,
          planId: 'plan-anual',
          quotaRemaining: 999,
          quotaUsed: 0,
          createdAt: new Date().toISOString(),
        } satisfies UserAccount,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao configurar administrador.' });
    }
  });

  // Admin Login
  app.post('/api/auth/admin-login', async (req, res) => {
    try {
      const { password } = req.body as { password?: string };
      if (!password) {
        res.status(400).json({ error: 'Informe a senha de administrador.' });
        return;
      }
      const envPass = getAdminBootstrapPasscode();
      let authorized = false;

      if (envPass) {
        authorized = timingSafeEqualString(password, envPass);
      } else {
        const storedHash = await repo.getAdminPasswordHash();
        if (!storedHash) {
          res.status(409).json({
            error: 'Nenhum administrador configurado ainda. Use a opção de Primeiro Acesso.',
          });
          return;
        }
        authorized = verifyPassword(password, storedHash);
      }

      if (!authorized) {
        res.status(401).json({ error: 'Senha de administrador inválida.' });
        return;
      }

      const adminEmail = getAdminEmail();
      const token = signAuthToken({
        sub: 'admin-root',
        role: 'admin',
        email: adminEmail,
      });
      res.json({
        token,
        user: {
          id: 'admin-root',
          name: 'Administrador SILA / Letra Alfa',
          email: adminEmail,
          role: 'admin',
          isMinor: false,
          guardianApproved: true,
          tutorModeEnabled: false,
          tutorLockedByParent: false,
          planId: 'plan-anual',
          quotaRemaining: 999,
          quotaUsed: 0,
          createdAt: new Date().toISOString(),
        } satisfies UserAccount,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro no login administrativo.' });
    }
  });

  // Current profile
  app.get('/api/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      if (req.auth!.role === 'admin') {
        res.json({
          user: {
            id: 'admin-root',
            name: 'Administrador SILA / Letra Alfa',
            email: getAdminEmail(),
            role: 'admin',
            isMinor: false,
            guardianApproved: true,
            tutorModeEnabled: false,
            tutorLockedByParent: false,
            planId: 'plan-anual',
            quotaRemaining: 999,
            quotaUsed: 0,
            createdAt: new Date().toISOString(),
          },
        });
        return;
      }
      const user = await repo.getUserById(req.auth!.sub);
      if (!user) {
        res.status(404).json({ error: 'Usuário não encontrado.' });
        return;
      }
      res.json({ user: toPublicUser(user) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao carregar perfil.' });
    }
  });

  // Toggle Modo Tutor (blocked if parent locked it!)
  app.patch('/api/me/tutor-mode', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = await repo.getUserById(req.auth!.sub);
      if (!user) {
        res.status(404).json({ error: 'Usuário não encontrado.' });
        return;
      }
      const { enabled } = req.body as { enabled?: boolean };
      if (user.tutorLockedByParent && enabled === false) {
        res.status(403).json({
          error: 'O Modo Tutor Guiado está bloqueado pelo seu responsável legal e não pode ser desativado.',
        });
        return;
      }
      const updated = await repo.updateUser(user.id, { tutorModeEnabled: Boolean(enabled) });
      res.json({ user: toPublicUser(updated!) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao atualizar Modo Tutor.' });
    }
  });

  // Redeem Voucher
  app.post('/api/vouchers/redeem', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { code } = req.body as { code?: string };
      if (!code || !code.trim()) {
        res.status(400).json({ error: 'Informe um código de voucher válido.' });
        return;
      }
      const voucher = await repo.getVoucherByCode(code);
      if (!voucher || !voucher.active) {
        res.status(404).json({ error: 'Voucher não encontrado ou inativo.' });
        return;
      }
      if (voucher.usedCount >= voucher.maxUses) {
        res.status(409).json({ error: 'Este voucher já atingiu o limite máximo de utilizações.' });
        return;
      }
      const user = await repo.getUserById(req.auth!.sub);
      if (!user) {
        res.status(404).json({ error: 'Conta não encontrada.' });
        return;
      }

      await repo.incrementVoucherUse(voucher.id);
      const updated = await repo.updateUser(user.id, {
        planId: voucher.planId || user.planId,
        quotaRemaining: user.quotaRemaining + voucher.quotaBonus,
      });

      res.json({
        message: `Voucher ${voucher.code} ativado com sucesso! +${voucher.quotaBonus} créditos adicionados.`,
        user: toPublicUser(updated!),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao resgatar voucher.' });
    }
  });

  // Saved Essays CRUD
  app.get('/api/essays', requireAuth, async (req: AuthenticatedRequest, res) => {
    const items = await repo.listEssaysByUser(req.auth!.sub);
    res.json({ essays: items });
  });

  app.post('/api/essays', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const payload = req.body as Partial<EssayRecord>;
      if (!payload.topicTitle || !payload.content) {
        res.status(400).json({ error: 'Tema e texto da redação são obrigatórios para salvar.' });
        return;
      }
      const metrics = analyzeEssayMetrics(payload.content);
      const now = new Date().toISOString();
      const record: EssayRecord = {
        id: payload.id || `essay-${crypto.randomUUID()}`,
        userId: req.auth!.sub,
        topicId: payload.topicId || 'custom',
        topicTitle: payload.topicTitle,
        title: payload.title || '',
        content: payload.content,
        wordCount: metrics.words,
        lineCount: metrics.estimatedLines,
        correction: payload.correction,
        tutorModeUsed: Boolean(payload.tutorModeUsed),
        createdAt: payload.createdAt || now,
        updatedAt: now,
      };
      const saved = await repo.saveEssay(record);
      res.json({ essay: saved });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao salvar redação.' });
    }
  });

  app.delete('/api/essays/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ok = await repo.deleteEssay(String(req.params.id), req.auth!.sub);
    res.json({ ok });
  });

  // Saved School Works CRUD
  app.get('/api/works', requireAuth, async (req: AuthenticatedRequest, res) => {
    const works = await repo.listWorksByUser(req.auth!.sub);
    res.json({ works });
  });

  app.post('/api/works', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const payload = req.body as Partial<SchoolWorkProject>;
      if (!payload.title || !payload.format) {
        res.status(400).json({ error: 'Título e formato do trabalho são obrigatórios.' });
        return;
      }
      const now = new Date().toISOString();
      const work: SchoolWorkProject = {
        id: payload.id || `work-${crypto.randomUUID()}`,
        userId: req.auth!.sub,
        format: payload.format,
        gradeOrCourse: payload.gradeOrCourse || 'Ensino Médio',
        subject: payload.subject || 'Geral',
        institution: payload.institution || '',
        authorName: payload.authorName || '',
        cityYear: payload.cityYear || 'Brasil · 2026',
        title: payload.title,
        subtitle: payload.subtitle || '',
        sections: Array.isArray(payload.sections) ? payload.sections : [],
        references: Array.isArray(payload.references) ? payload.references : [],
        createdAt: payload.createdAt || now,
        updatedAt: now,
      };
      const saved = await repo.saveWork(work);
      res.json({ work: saved });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao salvar trabalho.' });
    }
  });

  app.delete('/api/works/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ok = await repo.deleteWork(String(req.params.id), req.auth!.sub);
    res.json({ ok });
  });

  // Saved Seminars CRUD
  app.get('/api/seminars', requireAuth, async (req: AuthenticatedRequest, res) => {
    const seminars = await repo.listSeminarsByUser(req.auth!.sub);
    res.json({ seminars });
  });

  app.post('/api/seminars', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const payload = req.body as Partial<SeminarProject>;
      if (!payload.title) {
        res.status(400).json({ error: 'O título do seminário é obrigatório.' });
        return;
      }
      const seminar: SeminarProject = {
        id: payload.id || `sem-${crypto.randomUUID()}`,
        userId: req.auth!.sub,
        title: payload.title,
        subject: payload.subject || 'Apresentação Escolar',
        totalMinutes: Number(payload.totalMinutes) || 10,
        groupSize: Number(payload.groupSize) || 3,
        turns: Array.isArray(payload.turns) ? payload.turns : [],
        slides: Array.isArray(payload.slides) ? payload.slides : [],
        createdAt: payload.createdAt || new Date().toISOString(),
      };
      const saved = await repo.saveSeminar(seminar);
      res.json({ seminar: saved });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao salvar seminário.' });
    }
  });

  app.delete('/api/seminars/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const ok = await repo.deleteSeminar(String(req.params.id), req.auth!.sub);
    res.json({ ok });
  });

  app.get('/api/tutor-history', requireAuth, async (req: AuthenticatedRequest, res) => {
    const history = await repo.listTutorHistoryByUser(req.auth!.sub);
    res.json({ history });
  });

  // Helper to verify & consume quota on AI routes
  async function verifyAndConsumeQuota(userId: string): Promise<StoredUserRecord> {
    const user = await repo.getUserById(userId);
    if (!user) {
      throw Object.assign(new Error('Conta de usuário não encontrada.'), { statusCode: 404 });
    }
    if (user.quotaRemaining <= 0) {
      throw Object.assign(
        new Error(
          'Sua cota de créditos de IA acabou. Resgate um voucher ou contrate um plano na aba Planos.'
        ),
        { statusCode: 402 }
      );
    }
    const updated = await repo.updateUser(user.id, {
      quotaRemaining: user.quotaRemaining - 1,
      quotaUsed: user.quotaUsed + 1,
    });
    return updated!;
  }

  // Gemini Proxy 1: ENEM Essay Correction
  app.post('/api/gemini/correct-essay', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { essayId, topicId, topicTitle, essayTitle, content } = req.body as {
        essayId?: string;
        topicId?: string;
        topicTitle?: string;
        essayTitle?: string;
        content?: string;
      };
      if (!topicTitle || !content) {
        res.status(400).json({ error: 'Selecione um tema e escreva sua redação antes de corrigir.' });
        return;
      }
      const metrics = analyzeEssayMetrics(content);
      if (metrics.status === 'too_short' || metrics.status === 'empty') {
        res.status(400).json({
          error: `Texto muito curto (${metrics.estimatedLines} linhas estimadas). Escreva pelo menos 7 linhas para receber a correção no padrão ENEM.`,
        });
        return;
      }
      if (metrics.status === 'too_long') {
        res.status(400).json({
          error: `Seu texto ultrapassou o limite de 30 linhas do ENEM (${metrics.estimatedLines} linhas). Enxugue antes de enviar.`,
        });
        return;
      }

      const currentUser = await repo.getUserById(req.auth!.sub);
      if (!currentUser) {
        res.status(404).json({ error: 'Usuário não encontrado.' });
        return;
      }
      if (currentUser.quotaRemaining <= 0) {
        res.status(402).json({
          error: 'Sem créditos disponíveis. Ative um voucher ou plano na aba Planos & Vouchers.',
        });
        return;
      }

      const correction = await correctEnemEssayWithGemini({
        topicTitle,
        essayTitle: essayTitle || '',
        content,
        tutorMode: currentUser.tutorModeEnabled,
      });

      const updatedUser = await verifyAndConsumeQuota(currentUser.id);
      const now = new Date().toISOString();
      const savedEssay = await repo.saveEssay({
        id: essayId || `essay-${crypto.randomUUID()}`,
        userId: currentUser.id,
        topicId: topicId || 'custom',
        topicTitle,
        title: essayTitle || '',
        content,
        wordCount: metrics.words,
        lineCount: metrics.estimatedLines,
        correction,
        tutorModeUsed: currentUser.tutorModeEnabled,
        createdAt: now,
        updatedAt: now,
      });

      await repo.addTutorHistory({
        id: `tut-${crypto.randomUUID()}`,
        userId: currentUser.id,
        module: 'redacao',
        contextTitle: topicTitle,
        studentDraft: content.slice(0, 600),
        aiGuidance: `Correção ENEM (${correction.totalScore}/1000): ${correction.generalFeedback}`,
        tutorModeActive: currentUser.tutorModeEnabled,
        createdAt: now,
      });

      res.json({ correction, essay: savedEssay, user: toPublicUser(updatedUser) });
    } catch (err: unknown) {
      const status = (err as { statusCode?: number }).statusCode || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Erro ao corrigir redação.' });
    }
  });

  // Gemini Proxy 2: Modo Tutor Guiado for Essays
  app.post('/api/gemini/essay-tutor', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { topicTitle, studentParagraph, question } = req.body as {
        topicTitle?: string;
        studentParagraph?: string;
        question?: string;
      };
      if (!topicTitle) {
        res.status(400).json({ error: 'Informe ou selecione o tema da redação.' });
        return;
      }
      const currentUser = await repo.getUserById(req.auth!.sub);
      if (!currentUser) {
        res.status(404).json({ error: 'Usuário não encontrado.' });
        return;
      }
      if (currentUser.quotaRemaining <= 0) {
        res.status(402).json({
          error: 'Sem créditos disponíveis. Resgate um voucher ou escolha um plano.',
        });
        return;
      }

      const guidance = await assistEssayTutorWithGemini({
        topicTitle,
        studentParagraph: studentParagraph || '',
        question: question || '',
      });

      const updatedUser = await verifyAndConsumeQuota(currentUser.id);
      await repo.addTutorHistory({
        id: `tut-${crypto.randomUUID()}`,
        userId: currentUser.id,
        module: 'redacao',
        contextTitle: `Tutoria: ${topicTitle}`,
        studentDraft: (studentParagraph || question || 'Sem rascunho prévio').slice(0, 500),
        aiGuidance: `${guidance.conceptExplanation} | Perguntas: ${guidance.guidingQuestions.join(' / ')}`,
        tutorModeActive: true,
        createdAt: new Date().toISOString(),
      });

      res.json({ guidance, user: toPublicUser(updatedUser) });
    } catch (err: unknown) {
      const status = (err as { statusCode?: number }).statusCode || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Erro no Modo Tutor.' });
    }
  });

  // Gemini Proxy 3: School Work / Technical Report Section Assist
  app.post('/api/gemini/work-assist', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { format, gradeOrCourse, subject, workTitle, sectionTitle, currentText, studentGoal } =
        req.body as {
          format?: SchoolWorkProject['format'];
          gradeOrCourse?: string;
          subject?: string;
          workTitle?: string;
          sectionTitle?: string;
          currentText?: string;
          studentGoal?: string;
        };

      if (!workTitle || !sectionTitle || !format) {
        res.status(400).json({ error: 'Informe o título do trabalho, formato e seção selecionada.' });
        return;
      }

      const currentUser = await repo.getUserById(req.auth!.sub);
      if (!currentUser) {
        res.status(404).json({ error: 'Usuário não encontrado.' });
        return;
      }
      if (currentUser.quotaRemaining <= 0) {
        res.status(402).json({
          error: 'Sem créditos disponíveis. Resgate um voucher ou ative um plano.',
        });
        return;
      }

      const result = await assistWorkSectionWithGemini({
        format,
        gradeOrCourse: gradeOrCourse || 'Ensino Médio',
        subject: subject || 'Geral',
        workTitle,
        sectionTitle,
        currentText: currentText || '',
        studentGoal: studentGoal || '',
        tutorMode: currentUser.tutorModeEnabled,
      });

      const updatedUser = await verifyAndConsumeQuota(currentUser.id);
      await repo.addTutorHistory({
        id: `tut-${crypto.randomUUID()}`,
        userId: currentUser.id,
        module: 'trabalho',
        contextTitle: `${workTitle} — ${sectionTitle}`,
        studentDraft: (currentText || studentGoal || 'Início da seção').slice(0, 500),
        aiGuidance: `${result.guidanceText} | Perguntas: ${result.guidingQuestions.join(' / ')}`,
        tutorModeActive: currentUser.tutorModeEnabled,
        createdAt: new Date().toISOString(),
      });

      res.json({ result, tutorModeActive: currentUser.tutorModeEnabled, user: toPublicUser(updatedUser) });
    } catch (err: unknown) {
      const status = (err as { statusCode?: number }).statusCode || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Erro na assistência do trabalho.' });
    }
  });

  // Gemini Proxy 4: Seminar Generator
  app.post('/api/gemini/seminar-generate', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { title, subject, totalMinutes, groupSize, sourceSummary } = req.body as {
        title?: string;
        subject?: string;
        totalMinutes?: number;
        groupSize?: number;
        sourceSummary?: string;
      };

      if (!title || title.trim().length < 3) {
        res.status(400).json({ error: 'Informe o tema do seminário (mínimo 3 caracteres).' });
        return;
      }
      const minutes = Math.max(3, Math.min(45, Number(totalMinutes) || 10));
      const members = Math.max(1, Math.min(8, Number(groupSize) || 3));

      const currentUser = await repo.getUserById(req.auth!.sub);
      if (!currentUser) {
        res.status(404).json({ error: 'Usuário não encontrado.' });
        return;
      }
      if (currentUser.quotaRemaining <= 0) {
        res.status(402).json({
          error: 'Sem créditos disponíveis. Resgate um voucher ou ative um plano.',
        });
        return;
      }

      const generated = await generateSeminarWithGemini({
        title: title.trim(),
        subject: subject || 'Ensino Médio / Técnico',
        totalMinutes: minutes,
        groupSize: members,
        sourceSummary: sourceSummary || '',
      });

      const updatedUser = await verifyAndConsumeQuota(currentUser.id);
      const seminar = await repo.saveSeminar({
        id: `sem-${crypto.randomUUID()}`,
        userId: currentUser.id,
        title: title.trim(),
        subject: subject || 'Apresentação Escolar',
        totalMinutes: minutes,
        groupSize: members,
        turns: generated.turns,
        slides: generated.slides,
        createdAt: new Date().toISOString(),
      });

      res.json({ seminar, user: toPublicUser(updatedUser) });
    } catch (err: unknown) {
      const status = (err as { statusCode?: number }).statusCode || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Erro ao preparar seminário.' });
    }
  });

  // Parent routes (LGPD + Tutor Lock + History oversight)
  app.get(
    '/api/parent/dependents',
    requireAuth,
    requireRole('parent'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const parent = await repo.getUserById(req.auth!.sub);
        if (!parent) {
          res.status(404).json({ error: 'Responsável não encontrado.' });
          return;
        }
        const students = await repo.listMinorStudentsByGuardian(parent.email);
        const dependents = await Promise.all(
          students.map(async (student) => ({
            student: toPublicUser(student),
            essays: await repo.listEssaysByUser(student.id),
            works: await repo.listWorksByUser(student.id),
            tutorHistory: await repo.listTutorHistoryByUser(student.id),
          }))
        );
        res.json({ dependents });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao carregar dependentes.' });
      }
    }
  );

  app.post(
    '/api/parent/link-dependent',
    requireAuth,
    requireRole('parent'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { studentEmail } = req.body as { studentEmail?: string };
        if (!studentEmail) {
          res.status(400).json({ error: 'Informe o e-mail do estudante para vincular.' });
          return;
        }
        const parent = await repo.getUserById(req.auth!.sub);
        const student = await repo.getUserByEmail(studentEmail);
        if (!parent || !student || student.role !== 'student') {
          res.status(404).json({ error: 'Estudante não encontrado com este e-mail.' });
          return;
        }
        if (student.guardianEmail && student.guardianEmail.toLowerCase() !== parent.email.toLowerCase()) {
          res.status(403).json({
            error: 'Este estudante já possui outro responsável legal cadastrado.',
          });
          return;
        }
        const updated = await repo.updateUser(student.id, {
          guardianEmail: parent.email,
          guardianApproved: true,
        });
        res.json({ student: toPublicUser(updated!) });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao vincular dependente.' });
      }
    }
  );

  app.patch(
    '/api/parent/dependents/:studentId/approve-lgpd',
    requireAuth,
    requireRole('parent'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const parent = await repo.getUserById(req.auth!.sub);
        const student = await repo.getUserById(String(req.params.studentId));
        if (!parent || !student || student.guardianEmail?.toLowerCase() !== parent.email.toLowerCase()) {
          res.status(403).json({ error: 'Você não possui vínculo autorizado com este estudante.' });
          return;
        }
        const updated = await repo.updateUser(student.id, { guardianApproved: true });
        res.json({ student: toPublicUser(updated!) });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao aprovar ciência LGPD.' });
      }
    }
  );

  app.patch(
    '/api/parent/dependents/:studentId/tutor-lock',
    requireAuth,
    requireRole('parent'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const parent = await repo.getUserById(req.auth!.sub);
        const student = await repo.getUserById(String(req.params.studentId));
        if (!parent || !student || student.guardianEmail?.toLowerCase() !== parent.email.toLowerCase()) {
          res.status(403).json({ error: 'Você não possui vínculo autorizado com este estudante.' });
          return;
        }
        const { locked, tutorModeEnabled } = req.body as {
          locked?: boolean;
          tutorModeEnabled?: boolean;
        };
        const nextLocked = Boolean(locked);
        const nextEnabled = nextLocked ? true : Boolean(tutorModeEnabled);
        const updated = await repo.updateUser(student.id, {
          tutorLockedByParent: nextLocked,
          tutorModeEnabled: nextEnabled,
        });
        res.json({ student: toPublicUser(updated!) });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao atualizar trava do Modo Tutor.' });
      }
    }
  );

  // Admin routes
  app.get(
    '/api/admin/overview',
    requireAuth,
    requireRole('admin'),
    async (_req: AuthenticatedRequest, res) => {
      try {
        const [users, plans, vouchers, settings] = await Promise.all([
          repo.listUsers(),
          repo.listPlans(),
          repo.listVouchers(),
          repo.getSettings(),
        ]);
        res.json({
          driver: repo.driverName,
          users: users.map(toPublicUser),
          plans,
          vouchers,
          settings,
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao carregar painel administrativo.' });
      }
    }
  );

  app.put(
    '/api/admin/plans/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const id = String(req.params.id);
        const existing = await repo.getPlanById(id);
        const body = req.body as Partial<CommercialPlan>;
        const plan: CommercialPlan = {
          id,
          name: body.name ?? existing?.name ?? 'Plano SILA',
          audience: body.audience ?? existing?.audience ?? 'Estudantes',
          priceCents: Number(body.priceCents ?? existing?.priceCents ?? 0),
          billingLabel: body.billingLabel ?? existing?.billingLabel ?? 'Mensal',
          quotaCredits: Number(body.quotaCredits ?? existing?.quotaCredits ?? 10),
          description: body.description ?? existing?.description ?? '',
          features: Array.isArray(body.features) ? body.features : existing?.features ?? [],
          active: body.active !== undefined ? Boolean(body.active) : existing?.active ?? true,
        };
        const saved = await repo.upsertPlan(plan);
        res.json({ plan: saved });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao atualizar plano.' });
      }
    }
  );

  app.post(
    '/api/admin/vouchers',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { code, planId, quotaBonus, maxUses } = req.body as {
          code?: string;
          planId?: string;
          quotaBonus?: number;
          maxUses?: number;
        };
        const cleanCode = (code || '').trim().toUpperCase().replace(/\s+/g, '');
        if (cleanCode.length < 4) {
          res.status(400).json({ error: 'O código do voucher deve ter pelo menos 4 caracteres.' });
          return;
        }
        const existing = await repo.getVoucherByCode(cleanCode);
        if (existing) {
          res.status(409).json({ error: 'Já existe um voucher cadastrado com esse código.' });
          return;
        }
        const voucher = await repo.createVoucher({
          id: `vch-${crypto.randomUUID()}`,
          code: cleanCode,
          planId: planId || 'plan-10-enem',
          quotaBonus: Math.max(1, Number(quotaBonus) || 10),
          maxUses: Math.max(1, Number(maxUses) || 1),
          usedCount: 0,
          active: true,
          createdAt: new Date().toISOString(),
        });
        res.status(201).json({ voucher });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao criar voucher.' });
      }
    }
  );

  app.delete(
    '/api/admin/vouchers/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res) => {
      const ok = await repo.deleteVoucher(String(req.params.id));
      res.json({ ok });
    }
  );

  app.put(
    '/api/admin/settings',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const body = req.body as Partial<AdminSettings>;
        const updated = await repo.updateSettings({
          whatsappNumber: body.whatsappNumber?.trim(),
          pixKey: body.pixKey?.trim(),
          pixReceiverName: body.pixReceiverName?.trim(),
          externalPaymentUrl: body.externalPaymentUrl?.trim(),
          externalPaymentLabel: body.externalPaymentLabel?.trim(),
          supportNote: body.supportNote?.trim(),
        });
        res.json({ settings: updated });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao salvar configurações comerciais.' });
      }
    }
  );

  app.patch(
    '/api/admin/users/:id/quota',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { quotaRemaining, planId } = req.body as { quotaRemaining?: number; planId?: string };
        const user = await repo.getUserById(String(req.params.id));
        if (!user) {
          res.status(404).json({ error: 'Usuário não encontrado.' });
          return;
        }
        const updated = await repo.updateUser(user.id, {
          quotaRemaining: Math.max(0, Number(quotaRemaining ?? user.quotaRemaining)),
          planId: planId || user.planId,
        });
        res.json({ user: toPublicUser(updated!) });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao atualizar cota do usuário.' });
      }
    }
  );

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Rota de API não encontrada.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Servidor Alfa ENEM — Médio & Técnico (SILA) ativo na porta ${port} [driver=${repo.driverName}]`);
  });
}

bootstrapServer().catch((err) => {
  console.error('Falha ao iniciar servidor:', err);
  process.exit(1);
});

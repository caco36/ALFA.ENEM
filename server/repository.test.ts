import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Request, Response } from 'express';
import {
  type AuthenticatedRequest,
  hashPassword,
  requireAuth,
  requireRole,
  signAuthToken,
  timingSafeEqualString,
  verifyAuthToken,
  verifyPassword,
} from './auth.ts';
import { createRepository, JsonFileRepository } from './repository.ts';

function createMockResponse() {
  const res: Partial<Response> & { statusCode: number; body: unknown } = {
    statusCode: 200,
    body: null,
    status(code: number) {
      this.statusCode = code;
      return this as Response;
    },
    json(payload: unknown) {
      this.body = payload;
      return this as Response;
    },
  };
  return res as Response & { statusCode: number; body: unknown };
}

test('password hashing, timingSafeEqualString and verification work securely', () => {
  const hash = hashPassword('minhaSenha123');
  assert.equal(verifyPassword('minhaSenha123', hash), true);
  assert.equal(verifyPassword('senhaErrada', hash), false);
  assert.equal(timingSafeEqualString('SilaPass!2026', 'SilaPass!2026'), true);
  assert.equal(timingSafeEqualString('SilaPass!2026', 'SilaPass!2027'), false);
});

test('Bearer auth token signs, verifies payload, and rejects tampering or expiry', () => {
  const token = signAuthToken({ sub: 'usr-1', role: 'student', email: 'aluno@escola.br' });
  const verified = verifyAuthToken(token);
  assert.ok(verified);
  assert.equal(verified.sub, 'usr-1');
  assert.equal(verified.role, 'student');
  assert.equal(verifyAuthToken(`${token}tampered`), null);

  const expiredToken = signAuthToken({ sub: 'usr-1', role: 'student', email: 'a@b.br' }, -10);
  assert.equal(verifyAuthToken(expiredToken), null);
});

test('RBAC requireAuth and requireRole enforce permissions accurately', () => {
  const unauthReq = { headers: {} } as Request;
  const unauthRes = createMockResponse();
  let nextCalled = false;
  requireAuth(unauthReq as AuthenticatedRequest, unauthRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(unauthRes.statusCode, 401);

  const studentToken = signAuthToken({ sub: 'stu-1', role: 'student', email: 'stu@escola.br' });
  const studentReq = { headers: { authorization: `Bearer ${studentToken}` } } as AuthenticatedRequest;
  const studentRes = createMockResponse();
  nextCalled = false;
  requireAuth(studentReq, studentRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(studentReq.auth?.role, 'student');

  const adminGuard = requireRole('admin');
  const forbiddenRes = createMockResponse();
  let adminNext = false;
  adminGuard(studentReq, forbiddenRes, () => {
    adminNext = true;
  });
  assert.equal(adminNext, false);
  assert.equal(forbiddenRes.statusCode, 403);

  const parentToken = signAuthToken({ sub: 'par-1', role: 'parent', email: 'pai@familia.br' });
  const parentReq = { headers: { authorization: `Bearer ${parentToken}` } } as AuthenticatedRequest;
  requireAuth(parentReq, createMockResponse(), () => {});
  const parentGuard = requireRole('parent');
  let parentNext = false;
  parentGuard(parentReq, createMockResponse(), () => {
    parentNext = true;
  });
  assert.equal(parentNext, true);
});

test('JsonFileRepository persists users, LGPD minor links, parent tutor lock, vouchers and quotas', async () => {
  const tmpFile = path.join(os.tmpdir(), `sila_test_${Date.now()}.json`);
  const repo = new JsonFileRepository(tmpFile);
  await repo.init();

  const plans = await repo.listPlans();
  assert.ok(plans.some((p) => p.id === 'plan-10-enem' && p.priceCents === 1990));
  assert.ok(plans.some((p) => p.id === 'plan-anual' && p.priceCents === 14900));

  await repo.createUser({
    id: 'usr-minor-1',
    name: 'Ana Clara',
    email: 'ana@escola.br',
    passwordHash: hashPassword('123456'),
    role: 'student',
    studyTrack: '2º Ano EM',
    isMinor: true,
    guardianEmail: 'pai@familia.br',
    guardianApproved: false,
    tutorModeEnabled: true,
    tutorLockedByParent: false,
    planId: 'plan-free',
    quotaRemaining: 3,
    quotaUsed: 0,
    createdAt: new Date().toISOString(),
  });

  const minors = await repo.listMinorStudentsByGuardian('PAI@FAMILIA.BR');
  assert.equal(minors.length, 1);
  assert.equal(minors[0].name, 'Ana Clara');
  assert.equal(minors[0].guardianApproved, false);

  // Simulate parent LGPD approval + tutor mode lock + voucher credit addition
  await repo.updateUser('usr-minor-1', {
    guardianApproved: true,
    tutorLockedByParent: true,
    tutorModeEnabled: true,
  });

  const voucher = await repo.getVoucherByCode('ALFA10ENEM');
  assert.ok(voucher);
  assert.equal(voucher.quotaBonus, 10);
  await repo.incrementVoucherUse(voucher.id);
  const afterUse = await repo.getVoucherByCode('ALFA10ENEM');
  assert.equal(afterUse?.usedCount, 1);

  const updatedStudent = await repo.updateUser('usr-minor-1', {
    quotaRemaining: 3 + voucher.quotaBonus - 1,
    quotaUsed: 1,
  });
  assert.equal(updatedStudent?.guardianApproved, true);
  assert.equal(updatedStudent?.tutorLockedByParent, true);
  assert.equal(updatedStudent?.quotaRemaining, 12);
  assert.equal(updatedStudent?.quotaUsed, 1);

  await fs.rm(tmpFile, { force: true });
});

test('createRepository falls back gracefully to json when DB_DRIVER=mysql lacks MYSQL_HOST', async () => {
  const prevDriver = process.env.DB_DRIVER;
  const prevHost = process.env.MYSQL_HOST;
  process.env.DB_DRIVER = 'mysql';
  delete process.env.MYSQL_HOST;

  try {
    const repo = await createRepository();
    assert.equal(repo.driverName, 'json');
  } finally {
    if (prevDriver === undefined) delete process.env.DB_DRIVER;
    else process.env.DB_DRIVER = prevDriver;
    if (prevHost === undefined) delete process.env.MYSQL_HOST;
    else process.env.MYSQL_HOST = prevHost;
    await fs.rm(path.resolve(process.cwd(), 'data', 'sila_alfa_db.json'), { force: true });
    await fs.rmdir(path.resolve(process.cwd(), 'data')).catch(() => {});
  }
});

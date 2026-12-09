import test from 'node:test';
import assert from 'node:assert/strict';
import { Packer } from 'docx';
import {
  DEMO_ESSAY_RECORD,
  DEMO_SEMINAR_PROJECT,
  DEMO_WORK_PROJECT,
  ENEM_TOPICS_BANK,
  WORK_FORMAT_TEMPLATES,
} from './demoData';
import { buildSchoolWorkDocxDocument, buildSchoolWorkPdfDocument } from './documentExport';

test('0-API demo datasets and ENEM topic bank are complete and valid', () => {
  assert.ok(ENEM_TOPICS_BANK.length >= 5);
  for (const topic of ENEM_TOPICS_BANK) {
    assert.ok(topic.title.length > 10);
    assert.ok(topic.motivators.length >= 2);
  }

  assert.equal(DEMO_ESSAY_RECORD.correction?.totalScore, 920);
  assert.equal(DEMO_ESSAY_RECORD.correction?.competencies.length, 5);
  assert.ok(DEMO_SEMINAR_PROJECT.turns.length >= 3);
  assert.ok(DEMO_SEMINAR_PROJECT.slides.length >= 5);

  const formats = Object.keys(WORK_FORMAT_TEMPLATES);
  assert.deepEqual(formats.sort(), [
    'feira_ciencias',
    'relatorio_tecnico',
    'resumo_critico',
    'trabalho_escolar',
  ]);
});

test('deterministic PDF (A4) export generates multi-page ABNT document with 0 AI tokens', () => {
  const pdf = buildSchoolWorkPdfDocument(DEMO_WORK_PROJECT);
  assert.ok(pdf.getNumberOfPages() >= 4, 'PDF deve conter capa, sumário, conteúdo e referências');

  const arrayBuffer = pdf.output('arraybuffer');
  const bytes = new Uint8Array(arrayBuffer);
  const header = Buffer.from(bytes.slice(0, 5)).toString('ascii');
  assert.equal(header, '%PDF-');
  assert.ok(bytes.byteLength > 1500);
});

test('deterministic DOCX export generates valid Office Open XML archive with 0 AI tokens', async () => {
  const docx = buildSchoolWorkDocxDocument(DEMO_WORK_PROJECT);
  const buffer = await Packer.toBuffer(docx);
  assert.ok(buffer.byteLength > 2000);
  // DOCX is a ZIP container starting with 'PK'
  assert.equal(buffer.subarray(0, 2).toString('ascii'), 'PK');
});

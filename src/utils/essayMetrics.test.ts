import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeEssayMetrics,
  clampCompetencyScore,
  computeTotalEnemScore,
  countWords,
  formatCurrencyBRL,
} from './essayMetrics';
import { DEMO_ESSAY_RECORD } from './demoData';

test('countWords handles empty and multi-space strings', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   '), 0);
  assert.equal(countWords('Educação   digital   no Brasil'), 4);
});

test('analyzeEssayMetrics detects empty, too_short, valid, and too_long', () => {
  assert.equal(analyzeEssayMetrics('').status, 'empty');
  assert.equal(analyzeEssayMetrics('Linha curta\nSegunda linha').status, 'too_short');

  const demoMetrics = analyzeEssayMetrics(DEMO_ESSAY_RECORD.content);
  assert.equal(demoMetrics.status, 'valid');
  assert.ok(demoMetrics.estimatedLines >= 7 && demoMetrics.estimatedLines <= 30);

  const tooLong = Array.from({ length: 35 }, () => 'Parágrafo exemplo de linha').join('\n');
  assert.equal(analyzeEssayMetrics(tooLong).status, 'too_long');
});

test('ENEM competency clamping and total calculation', () => {
  assert.equal(clampCompetencyScore(250), 200);
  assert.equal(clampCompetencyScore(-20), 0);
  assert.equal(clampCompetencyScore(175), 180);

  const total = computeTotalEnemScore([
    { score: 180 },
    { score: 200 },
    { score: 180 },
    { score: 200 },
    { score: 160 },
  ]);
  assert.equal(total, 920);
});

test('formatCurrencyBRL formats cents correctly in PT-BR', () => {
  assert.match(formatCurrencyBRL(1990), /19,90/);
  assert.match(formatCurrencyBRL(14900), /149,00/);
});

import type { EssayCompetencyScore } from '../shared/types.ts';

export const ENEM_MIN_LINES = 7;
export const ENEM_MAX_LINES = 30;
export const CHARS_PER_ENEM_LINE = 80;

export interface EssayMetrics {
  words: number;
  characters: number;
  estimatedLines: number;
  status: 'empty' | 'too_short' | 'valid' | 'too_long';
  statusMessage: string;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * Calcula linhas estimadas no padrão ENEM considerando quebras de linha
 * explícitas e largura média de 65 caracteres por linha na folha oficial.
 */
export function estimateEnemLines(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const paragraphs = text.split(/\r?\n/);
  let totalLines = 0;
  for (const para of paragraphs) {
    const clean = para.trim();
    if (!clean) continue;
    totalLines += Math.max(1, Math.ceil(clean.length / CHARS_PER_ENEM_LINE));
  }
  return totalLines;
}

export function analyzeEssayMetrics(text: string): EssayMetrics {
  const trimmed = text.trim();
  const words = countWords(trimmed);
  const characters = trimmed.length;
  const estimatedLines = estimateEnemLines(text);

  if (words === 0) {
    return {
      words: 0,
      characters: 0,
      estimatedLines: 0,
      status: 'empty',
      statusMessage: 'Comece a escrever sua redação dissertativo-argumentativa (entre 7 e 30 linhas).',
    };
  }

  if (estimatedLines < ENEM_MIN_LINES) {
    return {
      words,
      characters,
      estimatedLines,
      status: 'too_short',
      statusMessage: `Atenção: mínimo oficial de ${ENEM_MIN_LINES} linhas no ENEM (faltam cerca de ${ENEM_MIN_LINES - estimatedLines} linhas para evitar nota zero).`,
    };
  }

  if (estimatedLines > ENEM_MAX_LINES) {
    return {
      words,
      characters,
      estimatedLines,
      status: 'too_long',
      statusMessage: `Atenção: limite máximo de ${ENEM_MAX_LINES} linhas na folha do ENEM (${estimatedLines - ENEM_MAX_LINES} linhas acima do limite).`,
    };
  }

  return {
    words,
    characters,
    estimatedLines,
    status: 'valid',
    statusMessage: `Extensão adequada para o ENEM (${estimatedLines} de ${ENEM_MAX_LINES} linhas permitidas).`,
  };
}

export function clampCompetencyScore(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  const clamped = Math.max(0, Math.min(200, Math.round(raw / 20) * 20));
  return clamped;
}

export function computeTotalEnemScore(competencies: Pick<EssayCompetencyScore, 'score'>[]): number {
  return competencies.reduce((acc, item) => acc + clampCompetencyScore(item.score), 0);
}

export function formatCurrencyBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

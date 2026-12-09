import { GoogleGenAI, Type } from '@google/genai';
import type {
  EssayCompetencyScore,
  EssayCorrectionResult,
  SeminarSlide,
  SeminarSpeakerTurn,
  WorkFormat,
} from '../src/shared/types.ts';
import { clampCompetencyScore, computeTotalEnemScore } from '../src/utils/essayMetrics.ts';

const GEMINI_MODEL = 'gemini-3-flash-preview';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'A chave GEMINI_API_KEY não está configurada no servidor. Configure-a em Settings > Secrets para usar os recursos de IA.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): Error {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('API_KEY_INVALID') || message.includes('400')) {
    return new Error('Chave da API Gemini inválida ou mal configurada no servidor. Verifique Settings > Secrets.');
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('403')) {
    return new Error('Permissão negada ao consultar a API Gemini. Verifique sua chave em Settings > Secrets.');
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return new Error('Limite temporário da API Gemini atingido. Aguarde alguns instantes e tente novamente.');
  }
  if (message.includes('GEMINI_API_KEY')) {
    return new Error(message);
  }
  return new Error(`Não foi possível concluir a solicitação de IA no momento: ${message}`);
}

export async function correctEnemEssayWithGemini(params: {
  topicTitle: string;
  essayTitle: string;
  content: string;
  tutorMode: boolean;
}): Promise<EssayCorrectionResult> {
  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Tema da redação: ${params.topicTitle}
Título (se informado): ${params.essayTitle || 'Sem título'}
Texto do estudante:
"""
${params.content}
"""`,
      config: {
        systemInstruction: `Você é um corretor oficial especialista em Redação do ENEM (INEP) e pedagogo da plataforma Letra Alfa.
Idioma obrigatório: Português do Brasil (PT-BR).
Avalie rigorosamente o texto dissertativo-argumentativo do estudante nas 5 competências oficiais do ENEM (C1, C2, C3, C4 e C5), atribuindo a cada uma nota múltipla de 20 entre 0 e 200 (0, 20, 40, 60, 80, 100, 120, 140, 160, 180 ou 200).
REGRA PEDAGÓGICA FUNDAMENTAL: Nunca reescreva a redação pronta para o estudante copiar. Aponte desvios específicos reais do texto enviado, pontos fortes e um plano prático de melhoria.
${
  params.tutorMode
    ? 'MODO TUTOR ANTI-COLA ATIVO: Inclua de 3 a 4 perguntas norteadoras (tutorQuestions) para ajudar o próprio aluno a aprimorar seus argumentos e proposta de intervenção sem entregar trechos prontos.'
    : 'Inclua 2 perguntas reflexivas de revisão em tutorQuestions.'
}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            generalFeedback: {
              type: Type.STRING,
              description: 'Parecer geral objetivo sobre a redação em PT-BR.',
            },
            competencies: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  competency: { type: Type.STRING, description: 'C1, C2, C3, C4 ou C5' },
                  title: { type: Type.STRING },
                  score: { type: Type.INTEGER, description: 'Nota de 0 a 200 (múltiplo de 20)' },
                  strengths: { type: Type.STRING },
                  deviations: { type: Type.STRING },
                  actionStep: { type: Type.STRING },
                },
                required: ['competency', 'title', 'score', 'strengths', 'deviations', 'actionStep'],
              },
            },
            strengths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            deviations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            improvementPlan: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            tutorQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'generalFeedback',
            'competencies',
            'strengths',
            'deviations',
            'improvementPlan',
            'tutorQuestions',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('A IA retornou uma resposta vazia na correção da redação.');
    }

    const parsed = JSON.parse(rawText) as Omit<EssayCorrectionResult, 'totalScore'>;
    const validCodes: Array<'C1' | 'C2' | 'C3' | 'C4' | 'C5'> = ['C1', 'C2', 'C3', 'C4', 'C5'];
    const defaultTitles: Record<'C1' | 'C2' | 'C3' | 'C4' | 'C5', string> = {
      C1: 'Domínio da norma padrão da língua portuguesa',
      C2: 'Compreensão do tema e repertório sociocultural',
      C3: 'Seleção, organização e defesa de argumentos',
      C4: 'Coesão e articulação textual',
      C5: 'Proposta de intervenção respeitando os direitos humanos',
    };

    const normalizedCompetencies: EssayCompetencyScore[] = validCodes.map((code, index) => {
      const found =
        parsed.competencies?.find((c) => c.competency?.toUpperCase().startsWith(code)) ??
        parsed.competencies?.[index];
      return {
        competency: code,
        title: found?.title || defaultTitles[code],
        score: clampCompetencyScore(Number(found?.score ?? 120)),
        strengths: found?.strengths || 'Estrutura identificável no texto.',
        deviations: found?.deviations || 'Sem desvios críticos informados.',
        actionStep: found?.actionStep || 'Revisar o parágrafo aplicando conectivos e clareza argumentativa.',
      };
    });

    return {
      totalScore: computeTotalEnemScore(normalizedCompetencies),
      generalFeedback: parsed.generalFeedback,
      competencies: normalizedCompetencies,
      strengths: parsed.strengths ?? [],
      deviations: parsed.deviations ?? [],
      improvementPlan: parsed.improvementPlan ?? [],
      tutorQuestions: parsed.tutorQuestions ?? [],
    };
  } catch (err) {
    throw formatGeminiError(err);
  }
}

export async function assistEssayTutorWithGemini(params: {
  topicTitle: string;
  studentParagraph: string;
  question: string;
}): Promise<{
  guidingQuestions: string[];
  conceptExplanation: string;
  paragraphFeedback: string;
}> {
  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Tema: ${params.topicTitle}
Dúvida do estudante: ${params.question || 'Como melhorar este parágrafo ou organizar ideias?'}
Rascunho atual do estudante:
"""
${params.studentParagraph || '(O estudante ainda está planejando as ideias)'}
"""`,
      config: {
        systemInstruction: `Você atua no MODO TUTOR GUIADO (ANTI-COLA) para Ensino Médio e ENEM em Português do Brasil.
PROIBIDO escrever parágrafos prontos ou frases completas para o aluno copiar e colar na redação.
Sua função é:
1) Gerar 3 a 4 perguntas norteadoras para destravar o raciocínio do aluno;
2) Explicar brevemente o conceito estrutural ou repertório solicitado;
3) Corrigir ou comentar o rascunho escrito pelo próprio aluno apontando melhorias pontuais sem reescrever o texto inteiro.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            guidingQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            conceptExplanation: { type: Type.STRING },
            paragraphFeedback: { type: Type.STRING },
          },
          required: ['guidingQuestions', 'conceptExplanation', 'paragraphFeedback'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) throw new Error('Resposta vazia do Tutor Guiado.');
    return JSON.parse(rawText);
  } catch (err) {
    throw formatGeminiError(err);
  }
}

export async function assistWorkSectionWithGemini(params: {
  format: WorkFormat;
  gradeOrCourse: string;
  subject: string;
  workTitle: string;
  sectionTitle: string;
  currentText: string;
  studentGoal: string;
  tutorMode: boolean;
}): Promise<{
  guidanceText: string;
  guidingQuestions: string[];
  suggestedOutline: string[];
  draftSuggestion?: string;
}> {
  try {
    const ai = getGeminiClient();
    const tutorRule = params.tutorMode
      ? `MODO TUTOR ANTI-COLA ATIVADO: NÃO entregue texto pronto em hipótese alguma! Deixe draftSuggestion vazio (""). Forneça apenas perguntas norteadoras, explicação conceitual, tópicos de roteiro e correção/comentário construtivo sobre o rascunho que o aluno já escreveu.`
      : `Modo Assistido Padrão: além das perguntas e roteiro em tópicos, você pode oferecer um parágrafo-modelo inicial em draftSuggestion para o aluno adaptar e aprofundar com suas próprias palavras e fontes.`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Formato: ${params.format}
Série/Curso: ${params.gradeOrCourse}
Disciplina: ${params.subject}
Título do Trabalho: ${params.workTitle}
Seção atual: ${params.sectionTitle}
Objetivo ou dúvida do aluno: ${params.studentGoal || 'Orientar a construção desta seção'}
Texto escrito pelo aluno até agora:
"""
${params.currentText || '(Ainda em branco)'}
"""`,
      config: {
        systemInstruction: `Você é orientador pedagógico da plataforma SILA / Letra Alfa para Ensino Médio (BNCC) e Ensino Técnico (ETEC/IF/SENAI) em Português do Brasil.
${tutorRule}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            guidanceText: { type: Type.STRING },
            guidingQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedOutline: { type: Type.ARRAY, items: { type: Type.STRING } },
            draftSuggestion: { type: Type.STRING },
          },
          required: ['guidanceText', 'guidingQuestions', 'suggestedOutline'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) throw new Error('Resposta vazia na orientação do trabalho.');
    const parsed = JSON.parse(rawText) as {
      guidanceText: string;
      guidingQuestions: string[];
      suggestedOutline: string[];
      draftSuggestion?: string;
    };

    if (params.tutorMode) {
      delete parsed.draftSuggestion;
    }
    return parsed;
  } catch (err) {
    throw formatGeminiError(err);
  }
}

export async function generateSeminarWithGemini(params: {
  title: string;
  subject: string;
  totalMinutes: number;
  groupSize: number;
  sourceSummary: string;
}): Promise<{
  turns: SeminarSpeakerTurn[];
  slides: SeminarSlide[];
}> {
  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Tema do Seminário: ${params.title}
Disciplina / Curso: ${params.subject}
Tempo total disponível: ${params.totalMinutes} minutos
Quantidade de integrantes no grupo: ${params.groupSize}
Base / resumo do trabalho (se houver):
"""
${params.sourceSummary || 'Gerar estrutura escolar/técnica completa adequada ao tema.'}
"""`,
      config: {
        systemInstruction: `Você é especialista em apresentações acadêmicas para Ensino Médio e Técnico no Brasil (PT-BR).
Crie um roteiro de seminário cronometrado dividindo exatamente os ${params.totalMinutes} minutos entre os ${params.groupSize} integrantes (cada turno com fala clara, natural para apresentação oral, papel na apresentação, minutos e dica de palco), e gere de 5 a 7 slides estruturados (título, 3 a 4 tópicos curtos e uma dica visual objetiva por slide).`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            turns: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  speaker: { type: Type.STRING },
                  role: { type: Type.STRING },
                  minutes: { type: Type.NUMBER },
                  speechScript: { type: Type.STRING },
                  keyCue: { type: Type.STRING },
                },
                required: ['speaker', 'role', 'minutes', 'speechScript', 'keyCue'],
              },
            },
            slides: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  slideNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                  visualTip: { type: Type.STRING },
                },
                required: ['slideNumber', 'title', 'bullets', 'visualTip'],
              },
            },
          },
          required: ['turns', 'slides'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) throw new Error('A IA retornou uma resposta vazia ao preparar o seminário.');
    const parsed = JSON.parse(rawText) as {
      turns: Array<Omit<SeminarSpeakerTurn, 'id'>>;
      slides: SeminarSlide[];
    };

    return {
      turns: (parsed.turns ?? []).map((t, i) => ({
        id: `turn-${i + 1}`,
        speaker: t.speaker,
        role: t.role,
        minutes: Number(t.minutes) || 1,
        speechScript: t.speechScript,
        keyCue: t.keyCue,
      })),
      slides: (parsed.slides ?? []).map((s, i) => ({
        slideNumber: Number(s.slideNumber) || i + 1,
        title: s.title,
        bullets: s.bullets ?? [],
        visualTip: s.visualTip || '',
      })),
    };
  } catch (err) {
    throw formatGeminiError(err);
  }
}

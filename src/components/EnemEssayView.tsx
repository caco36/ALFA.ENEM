import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import type { EssayCorrectionResult, EssayRecord, EssayTopic, UserAccount } from '../shared/types';
import { ENEM_TOPICS_BANK } from '../utils/demoData';
import { analyzeEssayMetrics } from '../utils/essayMetrics';

interface EnemEssayViewProps {
  user: UserAccount;
  onUserUpdated: (user: UserAccount) => void;
}

export function EnemEssayView({ user, onUserUpdated }: EnemEssayViewProps) {
  const [topics, setTopics] = useState<EssayTopic[]>(ENEM_TOPICS_BANK);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(ENEM_TOPICS_BANK[0].id);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customMotivator, setCustomMotivator] = useState('');

  const [essayId, setEssayId] = useState<string | undefined>(undefined);
  const [essayTitle, setEssayTitle] = useState('');
  const [content, setContent] = useState('');
  const [correction, setCorrection] = useState<EssayCorrectionResult | undefined>(undefined);
  const [savedEssays, setSavedEssays] = useState<EssayRecord[]>([]);

  // Tutor Guiado
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorReply, setTutorReply] = useState<{
    guidingQuestions: string[];
    conceptExplanation: string;
    paragraphFeedback: string;
  } | null>(null);

  const [loadingCorrect, setLoadingCorrect] = useState(false);
  const [loadingTutor, setLoadingTutor] = useState(false);
  const [loadingSave, setLoadingSave] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const selectedTopic = topics.find((t) => t.id === selectedTopicId) ?? topics[0];
  const metrics = analyzeEssayMetrics(content);

  useEffect(() => {
    apiRequest<{ essays: EssayRecord[] }>('/api/essays')
      .then((res) => setSavedEssays(res.essays))
      .catch(() => {});
  }, []);

  const handleAddCustomTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (customTitle.trim().length < 5) {
      setErrorMsg('Digite o título completo do tema personalizado (mínimo 5 caracteres).');
      return;
    }
    const newTopic: EssayTopic = {
      id: `custom-${Date.now()}`,
      title: customTitle.trim(),
      axis: 'Tema Personalizado',
      yearTag: 'Autoral',
      promptCommand: `Redija um texto dissertativo-argumentativo sobre "${customTitle.trim()}".`,
      motivators: customMotivator.trim()
        ? [customMotivator.trim()]
        : ['Utilize seus conhecimentos de atualidades, história, sociologia e dados confiáveis.'],
      isCustom: true,
    };
    setTopics((prev) => [newTopic, ...prev]);
    setSelectedTopicId(newTopic.id);
    setCustomTitle('');
    setCustomMotivator('');
    setShowCustomForm(false);
    setErrorMsg('');
  };

  const handleSaveDraft = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!content.trim()) {
      setErrorMsg('Escreva pelo menos um parágrafo antes de salvar o rascunho.');
      return;
    }
    setLoadingSave(true);
    try {
      const res = await apiRequest<{ essay: EssayRecord }>('/api/essays', {
        method: 'POST',
        body: {
          id: essayId,
          topicId: selectedTopic.id,
          topicTitle: selectedTopic.title,
          title: essayTitle,
          content,
          correction,
          tutorModeUsed: user.tutorModeEnabled,
        },
      });
      setEssayId(res.essay.id);
      setSavedEssays((prev) => [res.essay, ...prev.filter((item) => item.id !== res.essay.id)]);
      setInfoMsg('Rascunho salvo no seu histórico.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar rascunho.');
    } finally {
      setLoadingSave(false);
    }
  };

  const handleCorrectEssay = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (metrics.status === 'empty' || metrics.status === 'too_short') {
      setErrorMsg(
        `Sua redação tem ${metrics.estimatedLines} linha(s) estimada(s). No ENEM, o mínimo exigido é de 7 linhas para receber correção.`
      );
      return;
    }
    if (metrics.status === 'too_long') {
      setErrorMsg(
        `Sua redação ultrapassou o limite oficial de 30 linhas (${metrics.estimatedLines} linhas). Ajuste o texto antes de enviar.`
      );
      return;
    }

    setLoadingCorrect(true);
    try {
      const res = await apiRequest<{
        correction: EssayCorrectionResult;
        essay: EssayRecord;
        user: UserAccount;
      }>('/api/gemini/correct-essay', {
        method: 'POST',
        body: {
          essayId,
          topicId: selectedTopic.id,
          topicTitle: selectedTopic.title,
          essayTitle,
          content,
        },
      });
      setCorrection(res.correction);
      setEssayId(res.essay.id);
      setSavedEssays((prev) => [res.essay, ...prev.filter((i) => i.id !== res.essay.id)]);
      onUserUpdated(res.user);
      setInfoMsg('Correção concluída nas 5 competências do ENEM!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao corrigir redação.');
    } finally {
      setLoadingCorrect(false);
    }
  };

  const handleAskTutor = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!content.trim() && !tutorQuestion.trim()) {
      setErrorMsg('Escreva uma dúvida ou um parágrafo para receber orientação do Modo Tutor.');
      return;
    }
    setLoadingTutor(true);
    try {
      const res = await apiRequest<{
        guidance: {
          guidingQuestions: string[];
          conceptExplanation: string;
          paragraphFeedback: string;
        };
        user: UserAccount;
      }>('/api/gemini/essay-tutor', {
        method: 'POST',
        body: {
          topicTitle: selectedTopic.title,
          studentParagraph: content,
          question: tutorQuestion,
        },
      });
      setTutorReply(res.guidance);
      onUserUpdated(res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao consultar o Modo Tutor.');
    } finally {
      setLoadingTutor(false);
    }
  };

  const handleLoadSaved = (item: EssayRecord) => {
    setEssayId(item.id);
    setEssayTitle(item.title);
    setContent(item.content);
    setCorrection(item.correction);
    const matchingTopic = topics.find((t) => t.id === item.topicId);
    if (matchingTopic) {
      setSelectedTopicId(matchingTopic.id);
    }
    setErrorMsg('');
    setInfoMsg(`Redação "${item.topicTitle}" carregada no editor.`);
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      await apiRequest(`/api/essays/${id}`, { method: 'DELETE' });
      setSavedEssays((prev) => prev.filter((e) => e.id !== id));
      if (essayId === id) {
        setEssayId(undefined);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao remover redação.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Seletor de Tema ENEM + Tema Personalizado */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              1. Escolha o Tema da Redação ENEM
            </h2>
            <p className="text-sm text-slate-600">
              Selecione um tema do banco atual ou crie sua própria proposta com textos motivadores.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{showCustomForm ? 'Cancelar Tema' : 'Criar Tema Personalizado'}</span>
          </button>
        </div>

        {showCustomForm && (
          <form
            onSubmit={handleAddCustomTopic}
            className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
          >
            <div className="space-y-1">
              <label htmlFor="custom-topic-title" className="block text-sm font-medium text-slate-800">
                Título do tema personalizado
              </label>
              <input
                id="custom-topic-title"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Ex.: O impacto da inteligência artificial na educação básica brasileira"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="custom-topic-motivator"
                className="block text-sm font-medium text-slate-800"
              >
                Texto motivador ou dado de apoio (opcional)
              </label>
              <textarea
                id="custom-topic-motivator"
                rows={2}
                value={customMotivator}
                onChange={(e) => setCustomMotivator(e.target.value)}
                placeholder="Cole um trecho de notícia, dado estatístico ou citação de apoio..."
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Usar Este Tema
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {topics.map((topic) => {
            const active = topic.id === selectedTopic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopicId(topic.id)}
                className={`text-left p-4 rounded-xl border transition-colors space-y-1 ${
                  active
                    ? 'border-amber-500 bg-amber-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <p className="text-xs text-slate-500">
                  {topic.axis} · {topic.yearTag}
                </p>
                <p className="text-sm font-semibold text-slate-900 leading-snug">{topic.title}</p>
              </button>
            );
          })}
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BookOpen className="w-4 h-4 text-amber-600" />
            <span>Proposta e Textos Motivadores</span>
          </div>
          <p className="text-sm text-slate-700">{selectedTopic.promptCommand}</p>
          <div className="space-y-1.5 pt-1">
            {selectedTopic.motivators.map((m) => (
              <p key={m} className="text-xs sm:text-sm text-slate-600">
                {m}
              </p>
            ))}
          </div>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-900 rounded-lg px-4 py-3 text-sm flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-3 text-sm flex items-start gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{infoMsg}</span>
        </div>
      )}

      {/* Editor + Correção / Tutor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900">2. Folha de Redação</h2>
            <div className="flex items-center gap-4 text-xs font-mono-nums text-slate-600">
              <span>{metrics.words} palavras</span>
              <span>{metrics.estimatedLines} / 30 linhas</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="essay-title-input" className="block text-xs font-medium text-slate-600">
              Título da redação (opcional no ENEM)
            </label>
            <input
              id="essay-title-input"
              type="text"
              value={essayTitle}
              onChange={(e) => setEssayTitle(e.target.value)}
              placeholder="Ex.: Caminhos para a inclusão digital escolar"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="essay-body-textarea" className="block text-xs font-medium text-slate-600">
              Texto dissertativo-argumentativo
            </label>
            <textarea
              id="essay-body-textarea"
              rows={15}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Escreva aqui sua introdução, dois parágrafos de desenvolvimento e conclusão com proposta de intervenção (mínimo 7 linhas e máximo 30 linhas)..."
              className="w-full px-4 py-3 rounded-lg border border-slate-300 text-sm sm:text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div
            className={`rounded-lg px-3.5 py-2.5 text-xs sm:text-sm border flex items-center gap-2 ${
              metrics.status === 'valid'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : metrics.status === 'too_short' || metrics.status === 'too_long'
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{metrics.statusMessage}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={loadingSave}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{loadingSave ? 'Salvando...' : 'Salvar Rascunho'}</span>
            </button>

            <button
              type="button"
              onClick={handleCorrectEssay}
              disabled={loadingCorrect}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 disabled:opacity-60"
            >
              {loadingCorrect ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {loadingCorrect ? 'Corrigindo nas 5 competências...' : 'Corrigir Redação (1 crédito)'}
              </span>
            </button>
          </div>
        </div>

        {/* Coluna Direita: Resultado da Correção + Tutor Anti-Cola */}
        <div className="lg:col-span-5 space-y-6">
          {/* Tutor Guiado Interativo */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Tutor Guiado Anti-Cola
                </h3>
                <p className="text-xs text-slate-600">
                  Receba perguntas norteadoras e avaliação do seu parágrafo sem entrega de texto pronto.
                </p>
              </div>
              <HelpCircle className="w-5 h-5 text-emerald-700 shrink-0" />
            </div>

            <div className="space-y-2">
              <label htmlFor="tutor-question" className="block text-xs font-medium text-slate-700">
                Sua dúvida sobre tese, repertório ou proposta de intervenção
              </label>
              <input
                id="tutor-question"
                type="text"
                value={tutorQuestion}
                onChange={(e) => setTutorQuestion(e.target.value)}
                placeholder="Ex.: Minha tese está clara? Qual repertório combina com esse eixo?"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={handleAskTutor}
                disabled={loadingTutor}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {loadingTutor && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {loadingTutor ? 'Gerando orientação...' : 'Pedir Orientação Guiada (1 crédito)'}
                </span>
              </button>
            </div>

            {tutorReply && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">Explicação conceitual:</p>
                  <p className="text-slate-700 mt-0.5">{tutorReply.conceptExplanation}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Avaliação do seu rascunho:</p>
                  <p className="text-slate-700 mt-0.5">{tutorReply.paragraphFeedback}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Perguntas para destravar sua escrita:</p>
                  <ul className="list-disc pl-5 text-slate-700 mt-1 space-y-1">
                    {tutorReply.guidingQuestions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Resultado da Correção ENEM */}
          {correction ? (
            <div className="space-y-4">
              <div className="bg-slate-950 text-white rounded-xl p-6 space-y-3 border border-slate-800">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-slate-300">Nota Final ENEM</span>
                  <span className="font-mono-nums text-3xl font-bold text-amber-400">
                    {correction.totalScore} / 1000
                  </span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{correction.generalFeedback}</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Detalhamento C1 a C5
                </h3>
                <div className="divide-y divide-slate-200">
                  {correction.competencies.map((comp) => (
                    <div key={comp.competency} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {comp.competency} — {comp.title}
                        </span>
                        <span className="font-mono-nums text-sm font-bold text-emerald-700">
                          {comp.score}/200
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{comp.strengths}</p>
                      <p className="text-xs text-slate-600">
                        <strong>Desvios:</strong> {comp.deviations}
                      </p>
                      <p className="text-xs text-amber-800">
                        <strong>Ação prática:</strong> {comp.actionStep}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Plano de Melhoria
                </h3>
                <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                  {correction.improvementPlan.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
              Após enviar sua redação para correção, a nota de 0 a 1000 e o detalhamento das 5 competências aparecerão aqui.
            </div>
          )}
        </div>
      </div>

      {/* Histórico de Redações Salvas */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-slate-900">
          Minhas Redações Salvas ({savedEssays.length})
        </h3>
        {savedEssays.length === 0 ? (
          <p className="text-sm text-slate-600">
            Nenhuma redação salva ainda. Escreva acima e clique em "Salvar Rascunho" ou "Corrigir Redação".
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {savedEssays.map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-slate-900">{item.topicTitle}</p>
                  <p className="text-xs text-slate-500 font-mono-nums">
                    {item.lineCount} linhas · {item.wordCount} palavras ·{' '}
                    {item.correction ? `Nota ${item.correction.totalScore}/1000` : 'Rascunho sem correção'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleLoadSaved(item)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Abrir no Editor
                  </button>
                  <button
                    type="button"
                    aria-label={`Excluir redação ${item.topicTitle}`}
                    onClick={() => handleDeleteSaved(item.id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

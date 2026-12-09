import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import type {
  SchoolWorkProject,
  SchoolWorkSection,
  UserAccount,
  WorkFormat,
} from '../shared/types';
import { WORK_FORMAT_TEMPLATES } from '../utils/demoData';
import { exportSchoolWorkToDocx, exportSchoolWorkToPdf } from '../utils/documentExport';

interface SchoolWorkViewProps {
  user: UserAccount;
  onUserUpdated: (user: UserAccount) => void;
  onSendToSeminar: (work: SchoolWorkProject) => void;
}

function buildInitialWork(user: UserAccount, format: WorkFormat = 'trabalho_escolar'): SchoolWorkProject {
  const tpl = WORK_FORMAT_TEMPLATES[format];
  const now = new Date().toISOString();
  return {
    id: `work-draft-${Date.now()}`,
    userId: user.id,
    format,
    gradeOrCourse: user.studyTrack || '3º Ano EM',
    subject: 'Ciências Humanas / Biologia',
    institution: 'Escola Estadual / Instituto Técnico',
    authorName: user.name,
    cityYear: 'Brasil · 2026',
    title: '',
    subtitle: tpl.defaultSubtitle,
    sections: tpl.sections.map((s, idx) => ({
      id: `sec-${idx + 1}-${Date.now()}`,
      number: s.number,
      title: s.title,
      content: '',
      guidingPrompt: s.guidingPrompt,
    })),
    references: [
      'BRASIL. Ministério da Educação. Base Nacional Comum Curricular (BNCC). Brasília: MEC, 2018.',
    ],
    createdAt: now,
    updatedAt: now,
  };
}

export function SchoolWorkView({
  user,
  onUserUpdated,
  onSendToSeminar,
}: SchoolWorkViewProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [work, setWork] = useState<SchoolWorkProject>(() => buildInitialWork(user));
  const [savedWorks, setSavedWorks] = useState<SchoolWorkProject[]>([]);
  const [activeSectionId, setActiveSectionId] = useState<string>(work.sections[0]?.id ?? '');
  const [studentGoal, setStudentGoal] = useState('');
  const [newRefText, setNewRefText] = useState('');

  const [aiResult, setAiResult] = useState<{
    guidanceText: string;
    guidingQuestions: string[];
    suggestedOutline: string[];
    draftSuggestion?: string;
    tutorModeActive: boolean;
  } | null>(null);

  const [loadingAi, setLoadingAi] = useState(false);
  const [loadingSave, setLoadingSave] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    apiRequest<{ works: SchoolWorkProject[] }>('/api/works')
      .then((res) => setSavedWorks(res.works))
      .catch(() => {});
  }, []);

  const currentSection =
    work.sections.find((s) => s.id === activeSectionId) ?? work.sections[0];

  const handleFormatChange = (format: WorkFormat) => {
    const tpl = WORK_FORMAT_TEMPLATES[format];
    const nextSections: SchoolWorkSection[] = tpl.sections.map((s, idx) => ({
      id: `sec-${idx + 1}-${Date.now()}`,
      number: s.number,
      title: s.title,
      content: '',
      guidingPrompt: s.guidingPrompt,
    }));
    setWork((prev) => ({
      ...prev,
      format,
      subtitle: tpl.defaultSubtitle,
      sections: nextSections,
    }));
    setActiveSectionId(nextSections[0]?.id ?? '');
    setAiResult(null);
  };

  const handleAddSection = () => {
    const nextNumber = String(work.sections.length + 1);
    const created: SchoolWorkSection = {
      id: `sec-${Date.now()}`,
      number: nextNumber,
      title: `Nova Seção ${nextNumber}`,
      content: '',
      guidingPrompt: 'Desenvolva os argumentos e dados desta seção com clareza.',
    };
    setWork((prev) => ({ ...prev, sections: [...prev.sections, created] }));
    setActiveSectionId(created.id);
  };

  const handleUpdateSection = (id: string, patch: Partial<SchoolWorkSection>) => {
    setWork((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const handleRemoveSection = (id: string) => {
    if (work.sections.length <= 1) {
      setErrorMsg('O trabalho precisa manter pelo menos 1 seção no sumário.');
      return;
    }
    const filtered = work.sections
      .filter((s) => s.id !== id)
      .map((s, idx) => ({ ...s, number: String(idx + 1) }));
    setWork((prev) => ({ ...prev, sections: filtered }));
    if (activeSectionId === id) {
      setActiveSectionId(filtered[0]?.id ?? '');
    }
  };

  const handleAssistSection = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!work.title.trim()) {
      setErrorMsg('Preencha o título do trabalho na Etapa 1 antes de solicitar orientação.');
      return;
    }
    if (!currentSection) return;
    setLoadingAi(true);
    try {
      const res = await apiRequest<{
        result: {
          guidanceText: string;
          guidingQuestions: string[];
          suggestedOutline: string[];
          draftSuggestion?: string;
        };
        tutorModeActive: boolean;
        user: UserAccount;
      }>('/api/gemini/work-assist', {
        method: 'POST',
        body: {
          format: work.format,
          gradeOrCourse: work.gradeOrCourse,
          subject: work.subject,
          workTitle: work.title,
          sectionTitle: currentSection.title,
          currentText: currentSection.content,
          studentGoal,
        },
      });
      setAiResult({ ...res.result, tutorModeActive: res.tutorModeActive });
      onUserUpdated(res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao orientar seção.');
    } finally {
      setLoadingAi(false);
    }
  };

  const handleSaveWork = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!work.title.trim()) {
      setErrorMsg('Informe o título do trabalho antes de salvar.');
      return;
    }
    setLoadingSave(true);
    try {
      const res = await apiRequest<{ work: SchoolWorkProject }>('/api/works', {
        method: 'POST',
        body: work,
      });
      setWork(res.work);
      setSavedWorks((prev) => [res.work, ...prev.filter((w) => w.id !== res.work.id)]);
      setInfoMsg('Trabalho salvo na sua conta com sucesso.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar trabalho.');
    } finally {
      setLoadingSave(false);
    }
  };

  const handleAddReference = () => {
    if (!newRefText.trim()) return;
    setWork((prev) => ({ ...prev, references: [...prev.references, newRefText.trim()] }));
    setNewRefText('');
  };

  const handleExportPdf = () => {
    setErrorMsg('');
    if (!work.title.trim()) {
      setErrorMsg('Informe um título na Etapa 1 antes de exportar o PDF.');
      return;
    }
    try {
      exportSchoolWorkToPdf(work);
      setInfoMsg('PDF (A4 ABNT) gerado e baixado sem consumir créditos de IA.');
    } catch {
      setErrorMsg('Não foi possível gerar o arquivo PDF.');
    }
  };

  const handleExportDocx = async () => {
    setErrorMsg('');
    if (!work.title.trim()) {
      setErrorMsg('Informe um título na Etapa 1 antes de exportar o DOCX.');
      return;
    }
    try {
      await exportSchoolWorkToDocx(work);
      setInfoMsg('Arquivo DOCX gerado e baixado sem consumir créditos de IA.');
    } catch {
      setErrorMsg('Não foi possível gerar o arquivo DOCX.');
    }
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      await apiRequest(`/api/works/${id}`, { method: 'DELETE' });
      setSavedWorks((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao excluir trabalho.');
    }
  };

  const stepLabels: Array<{ id: 1 | 2 | 3 | 4; label: string }> = [
    { id: 1, label: '1. Formato e Capa' },
    { id: 2, label: '2. Sumário Editável' },
    { id: 3, label: '3. Escrita por Seção' },
    { id: 4, label: '4. Revisão e Exportação' },
  ];

  return (
    <div className="space-y-8">
      {/* Navegação por Etapas */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {stepLabels.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                step === s.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSaveWork}
            disabled={loadingSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>{loadingSave ? 'Salvando...' : 'Salvar Projeto'}</span>
          </button>
          <button
            type="button"
            onClick={() => onSendToSeminar(work)}
            className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs sm:text-sm font-semibold hover:bg-amber-400 whitespace-nowrap"
          >
            Transformar em Seminário
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-900 rounded-lg px-4 py-3 text-sm flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-3 text-sm flex items-start gap-2"
        >
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{infoMsg}</span>
        </div>
      )}

      {/* Etapa 1: Formato e Dados da Capa */}
      {step === 1 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Escolha o Formato e Dados Institucionais
            </h2>
            <p className="text-sm text-slate-600">
              Alinhado à BNCC e às normas ABNT simplificadas para Ensino Médio e Técnico.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(Object.keys(WORK_FORMAT_TEMPLATES) as WorkFormat[]).map((fmt) => {
              const item = WORK_FORMAT_TEMPLATES[fmt];
              const selected = work.format === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => handleFormatChange(fmt)}
                  className={`text-left p-4 rounded-xl border transition-colors space-y-1 ${
                    selected
                      ? 'border-amber-500 bg-amber-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="font-display text-base font-bold text-slate-900">{item.label}</p>
                  <p className="text-xs sm:text-sm text-slate-600">{item.description}</p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="work-title" className="block text-sm font-medium text-slate-800">
                Título do Trabalho ou Relatório
              </label>
              <input
                id="work-title"
                type="text"
                value={work.title}
                onChange={(e) => setWork((p) => ({ ...p, title: e.target.value }))}
                placeholder="Ex.: Impactos da Energia Solar em Escolas Públicas"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="work-subtitle" className="block text-sm font-medium text-slate-800">
                Subtítulo
              </label>
              <input
                id="work-subtitle"
                type="text"
                value={work.subtitle}
                onChange={(e) => setWork((p) => ({ ...p, subtitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="work-institution" className="block text-sm font-medium text-slate-800">
                Escola / Instituto (ETEC, IF, SENAI ou Colégio)
              </label>
              <input
                id="work-institution"
                type="text"
                value={work.institution}
                onChange={(e) => setWork((p) => ({ ...p, institution: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="work-author" className="block text-sm font-medium text-slate-800">
                Nome(s) do(s) Autor(es)
              </label>
              <input
                id="work-author"
                type="text"
                value={work.authorName}
                onChange={(e) => setWork((p) => ({ ...p, authorName: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="work-grade" className="block text-sm font-medium text-slate-800">
                Série / Curso Técnico
              </label>
              <input
                id="work-grade"
                type="text"
                value={work.gradeOrCourse}
                onChange={(e) => setWork((p) => ({ ...p, gradeOrCourse: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="work-subject" className="block text-sm font-medium text-slate-800">
                Disciplina / Área do Conhecimento
              </label>
              <input
                id="work-subject"
                type="text"
                value={work.subject}
                onChange={(e) => setWork((p) => ({ ...p, subject: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              <span>Avançar para Sumário</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Etapa 2: Estrutura / Sumário Editável */}
      {step === 2 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Estrutura e Sumário Editável
              </h2>
              <p className="text-sm text-slate-600">
                Personalize os títulos das seções ou adicione novos capítulos antes de redigir.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddSection}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Seção</span>
            </button>
          </div>

          <div className="space-y-3">
            {work.sections.map((sec) => (
              <div
                key={sec.id}
                className="border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <span className="font-mono-nums text-sm font-bold text-slate-500 w-8">
                  {sec.number}.
                </span>
                <input
                  type="text"
                  aria-label={`Título da seção ${sec.number}`}
                  value={sec.title}
                  onChange={(e) => handleUpdateSection(sec.id, { title: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium"
                />
                <button
                  type="button"
                  aria-label={`Remover seção ${sec.title}`}
                  onClick={() => handleRemoveSection(sec.id)}
                  className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 self-end sm:self-auto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              <span>Ir para Escrita Assistida</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Etapa 3: Escrita Assistida por Seção */}
      {step === 3 && currentSection && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {work.sections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setActiveSectionId(sec.id);
                    setAiResult(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    sec.id === currentSection.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {sec.number}. {sec.title}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {currentSection.number}. {currentSection.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">{currentSection.guidingPrompt}</p>
            </div>

            <textarea
              rows={12}
              aria-label={`Conteúdo da seção ${currentSection.title}`}
              value={currentSection.content}
              onChange={(e) => handleUpdateSection(currentSection.id, { content: e.target.value })}
              placeholder="Redija aqui o conteúdo desta seção com suas palavras..."
              className="w-full px-4 py-3 rounded-lg border border-slate-300 text-sm sm:text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500"
            />

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Sumário</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                <span>Revisão e Exportação</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-base font-bold text-slate-900">
                {user.tutorModeEnabled
                  ? 'Orientação Guiada (Modo Tutor Sem Cola Ativo)'
                  : 'Assistente de Escrita da Seção'}
              </h3>
              <p className="text-xs text-slate-600">
                {user.tutorModeEnabled
                  ? 'A IA gera perguntas norteadoras, roteiro em tópicos e comentários sobre o seu texto — sem entregar texto pronto para copiar.'
                  : 'Receba roteiro de tópicos, perguntas e apoio estrutural para esta seção.'}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="work-ai-goal" className="block text-xs font-medium text-slate-700">
                O que você precisa destravar ou revisar nesta seção?
              </label>
              <input
                id="work-ai-goal"
                type="text"
                value={studentGoal}
                onChange={(e) => setStudentGoal(e.target.value)}
                placeholder="Ex.: Como estruturar a metodologia passo a passo?"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={handleAssistSection}
                disabled={loadingAi}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{loadingAi ? 'Consultando orientador...' : 'Orientar Esta Seção (1 crédito)'}</span>
              </button>
            </div>

            {aiResult && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">Análise e Orientação:</p>
                  <p className="text-slate-700 mt-1">{aiResult.guidanceText}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Roteiro em Tópicos:</p>
                  <ul className="list-disc pl-5 text-slate-700 mt-1 space-y-1">
                    {aiResult.suggestedOutline.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Perguntas Norteadoras:</p>
                  <ul className="list-disc pl-5 text-slate-700 mt-1 space-y-1">
                    {aiResult.guidingQuestions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </div>
                {!aiResult.tutorModeActive && aiResult.draftSuggestion && (
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <p className="font-semibold text-slate-900">Parágrafo-modelo para adaptar:</p>
                    <p className="text-xs text-slate-700">{aiResult.draftSuggestion}</p>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSection(currentSection.id, {
                          content: currentSection.content
                            ? `${currentSection.content}\n\n${aiResult.draftSuggestion}`
                            : aiResult.draftSuggestion!,
                        })
                      }
                      className="px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-semibold"
                    >
                      Inserir no Rascunho para Editar
                    </button>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Etapa 4: Referências, Revisão e Exportação Determinística */}
      {step === 4 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Revisão Final &amp; Exportação ABNT (0 tokens de IA)
              </h2>
              <p className="text-sm text-slate-600">
                Gere o arquivo PDF (A4) ou DOCX editável com capa, sumário, corpo formatado e referências.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                <Download className="w-4 h-4" />
                <span>Exportar PDF (A4)</span>
              </button>
              <button
                type="button"
                onClick={handleExportDocx}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-600"
              >
                <Download className="w-4 h-4" />
                <span>Exportar DOCX</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              Referências Bibliográficas (ABNT)
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newRefText}
                onChange={(e) => setNewRefText(e.target.value)}
                placeholder="SOBRENOME, Nome. Título da obra. Cidade: Editora, Ano."
                className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={handleAddReference}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold"
              >
                Adicionar
              </button>
            </div>
            <ul className="space-y-1.5 text-sm text-slate-700">
              {work.references.map((ref, idx) => (
                <li
                  key={`${ref}-${idx}`}
                  className="flex items-center justify-between gap-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200"
                >
                  <span>{ref}</span>
                  <button
                    type="button"
                    aria-label="Remover referência"
                    onClick={() =>
                      setWork((p) => ({
                        ...p,
                        references: p.references.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-slate-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="text-center border-b border-slate-200 pb-4 space-y-1">
              <p className="text-xs font-bold uppercase text-slate-500">{work.institution}</p>
              <p className="text-sm font-semibold text-slate-800">{work.authorName}</p>
              <h4 className="font-display text-lg font-bold text-slate-900 pt-2">
                {work.title || '(Sem título definido)'}
              </h4>
              <p className="text-xs text-slate-600">{work.subtitle}</p>
            </div>
            {work.sections.map((sec) => (
              <div key={sec.id} className="space-y-1">
                <h5 className="text-sm font-bold text-slate-900">
                  {sec.number}. {sec.title}
                </h5>
                <p className="text-sm text-slate-700 whitespace-pre-line">
                  {sec.content || '[Seção ainda sem texto redigido]'}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Trabalhos Salvos */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-slate-900">
          Meus Trabalhos e Relatórios Salvos ({savedWorks.length})
        </h3>
        {savedWorks.length === 0 ? (
          <p className="text-sm text-slate-600">
            Nenhum trabalho salvo ainda. Preencha as etapas acima e clique em "Salvar Projeto".
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {savedWorks.map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-500">
                    {WORK_FORMAT_TEMPLATES[item.format].shortLabel} · {item.subject} ·{' '}
                    {item.sections.length} seções
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setWork(item);
                      setActiveSectionId(item.sections[0]?.id ?? '');
                      setStep(3);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    aria-label={`Excluir trabalho ${item.title}`}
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

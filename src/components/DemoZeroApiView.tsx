import { useState } from 'react';
import { Check, Copy, Download, FileText, GraduationCap, Presentation } from 'lucide-react';
import { DEMO_ESSAY_RECORD, DEMO_SEMINAR_PROJECT, DEMO_WORK_PROJECT } from '../utils/demoData';
import {
  exportSchoolWorkToDocx,
  exportSchoolWorkToPdf,
  exportSeminarToPdf,
} from '../utils/documentExport';

interface DemoZeroApiViewProps {
  onOpenAuth: () => void;
}

export function DemoZeroApiView({ onOpenAuth }: DemoZeroApiViewProps) {
  const [activeTab, setActiveTab] = useState<'redacao' | 'trabalho' | 'seminario'>('redacao');
  const [exportStatus, setExportStatus] = useState<string>('');
  const [copiedScript, setCopiedScript] = useState(false);
  const [techImgFailed, setTechImgFailed] = useState(false);

  const correction = DEMO_ESSAY_RECORD.correction!;

  const handleExportPdf = () => {
    try {
      exportSchoolWorkToPdf(DEMO_WORK_PROJECT);
      setExportStatus('PDF (A4) do trabalho demonstrativo gerado e baixado com sucesso.');
    } catch {
      setExportStatus('Não foi possível gerar o PDF neste navegador.');
    }
  };

  const handleExportDocx = async () => {
    try {
      await exportSchoolWorkToDocx(DEMO_WORK_PROJECT);
      setExportStatus('Arquivo DOCX do trabalho demonstrativo gerado e baixado com sucesso.');
    } catch {
      setExportStatus('Não foi possível gerar o DOCX neste navegador.');
    }
  };

  const handleCopySeminar = async () => {
    const text = [
      `SEMINÁRIO: ${DEMO_SEMINAR_PROJECT.title}`,
      '',
      ...DEMO_SEMINAR_PROJECT.turns.map(
        (t) => `${t.speaker} (${t.minutes} min) — ${t.role}\nFala: ${t.speechScript}\nDica: ${t.keyCue}\n`
      ),
      'SLIDES:',
      ...DEMO_SEMINAR_PROJECT.slides.map(
        (s) =>
          `Slide ${s.slideNumber}: ${s.title}\n${s.bullets.map((b) => `- ${b}`).join('\n')}\nVisual: ${s.visualTip}\n`
      ),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      setExportStatus('Copie manualmente o roteiro exibido abaixo.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="bg-slate-950 text-white rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-slate-800">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs sm:text-sm font-medium text-emerald-400">
            Modo Visitante · Demonstração Completa (0 tokens de API consumidos)
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Explore exemplos reais da plataforma antes de criar sua conta
          </h1>
          <p className="text-sm text-slate-300">
            Navegue abaixo entre uma Redação ENEM corrigida nas 5 competências, um Relatório Técnico pronto para exportar em PDF/DOCX e um Roteiro de Seminário cronometrado.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAuth}
          className="px-5 py-3 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
        >
          Criar Conta para Usar com Meus Textos
        </button>
      </div>

      {/* Seletor de Demonstração */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('redacao')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'redacao'
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-700 hover:text-slate-950'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Redação ENEM (Nota 920)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('trabalho')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'trabalho'
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-700 hover:text-slate-950'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Relatório Técnico ABNT</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('seminario')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'seminario'
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-700 hover:text-slate-950'
          }`}
        >
          <Presentation className="w-4 h-4" />
          <span>Seminário &amp; Slides</span>
        </button>
      </div>

      {activeTab === 'redacao' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <article className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1 border-b border-slate-200 pb-4">
              <p className="text-xs text-slate-500">
                Tema ENEM · {DEMO_ESSAY_RECORD.lineCount} linhas · {DEMO_ESSAY_RECORD.wordCount} palavras
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {DEMO_ESSAY_RECORD.topicTitle}
              </h2>
              <p className="text-sm font-medium text-slate-700">
                Título: {DEMO_ESSAY_RECORD.title}
              </p>
            </div>
            <div className="space-y-4 text-slate-800 text-base leading-relaxed whitespace-pre-line">
              {DEMO_ESSAY_RECORD.content}
            </div>
          </article>

          <aside className="lg:col-span-5 space-y-6">
            <div className="bg-slate-950 text-white rounded-xl p-6 space-y-4 border border-slate-800">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-slate-300">Nota Global Estimada</span>
                <span className="font-mono-nums text-4xl font-bold text-amber-400">
                  {correction.totalScore} / 1000
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{correction.generalFeedback}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Avaliação das 5 Competências
              </h3>
              <div className="divide-y divide-slate-200">
                {correction.competencies.map((comp) => (
                  <div key={comp.competency} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {comp.competency} — {comp.title}
                      </span>
                      <span className="font-mono-nums text-sm font-bold text-emerald-700 shrink-0">
                        {comp.score}/200
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-800">Ponto forte:</strong> {comp.strengths}
                    </p>
                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-800">Desvio identificado:</strong> {comp.deviations}
                    </p>
                    <p className="text-xs text-amber-800">
                      <strong>Próximo passo:</strong> {comp.actionStep}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Plano Prático de Melhoria
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                {correction.improvementPlan.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}

      {activeTab === 'trabalho' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-500">
                Relatório Técnico (ETEC / IF) · {DEMO_WORK_PROJECT.gradeOrCourse}
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {DEMO_WORK_PROJECT.title}
              </h2>
              <p className="text-sm text-slate-600">{DEMO_WORK_PROJECT.institution}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Baixar PDF (A4)</span>
              </button>
              <button
                type="button"
                onClick={handleExportDocx}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-600 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Baixar DOCX</span>
              </button>
            </div>
          </div>

          {exportStatus && (
            <div
              role="status"
              className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-3 text-sm"
            >
              {exportStatus}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="border-b border-slate-200 pb-4 space-y-1">
                <h3 className="font-display text-lg font-bold text-slate-900">Sumário do Documento</h3>
                <ul className="text-sm text-slate-600 space-y-1">
                  {DEMO_WORK_PROJECT.sections.map((s) => (
                    <li key={s.id}>
                      {s.number}. {s.title}
                    </li>
                  ))}
                  <li>Referências Bibliográficas (ABNT)</li>
                </ul>
              </div>

              {DEMO_WORK_PROJECT.sections.map((sec) => (
                <section key={sec.id} className="space-y-2">
                  <h4 className="font-display text-base font-bold text-slate-900">
                    {sec.number}. {sec.title}
                  </h4>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{sec.content}</p>
                </section>
              ))}

              <div className="border-t border-slate-200 pt-4 space-y-2">
                <h4 className="font-display text-base font-bold text-slate-900">Referências</h4>
                <ul className="space-y-1.5 text-sm text-slate-600">
                  {DEMO_WORK_PROJECT.references.map((ref) => (
                    <li key={ref}>{ref}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {!techImgFailed ? (
                  <img
                    src="/src/assets/images/ilustracao_laboratorio_tecnico_1796775289224.jpg"
                    alt="Bancada técnica demonstrativa com painel solar fotovoltaico e caderno esquemático"
                    referrerPolicy="no-referrer"
                    onError={() => setTechImgFailed(true)}
                    className="w-full h-52 object-cover"
                  />
                ) : (
                  <div className="h-52 bg-slate-900 p-6 flex items-end text-white font-display font-semibold">
                    Protótipo Fotovoltaico Escolar
                  </div>
                )}
                <div className="p-5 space-y-2">
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Padrão ABNT Simplificado
                  </h3>
                  <p className="text-sm text-slate-600">
                    A exportação gera automaticamente capa institucional, sumário paginado, seções numeradas com margens oficiais (3 cm / 2 cm) e página final de referências — sem gastar créditos de IA.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'seminario' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-500">
                {DEMO_SEMINAR_PROJECT.subject} · {DEMO_SEMINAR_PROJECT.totalMinutes} min ·{' '}
                {DEMO_SEMINAR_PROJECT.groupSize} integrantes
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {DEMO_SEMINAR_PROJECT.title}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopySeminar}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 whitespace-nowrap"
              >
                {copiedScript ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedScript ? 'Roteiro Copiado' : 'Copiar Roteiro'}</span>
              </button>
              <button
                type="button"
                onClick={() => exportSeminarToPdf(DEMO_SEMINAR_PROJECT)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Baixar PDF do Seminário</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Roteiro Cronometrado por Integrante
              </h3>
              <div className="divide-y divide-slate-200">
                {DEMO_SEMINAR_PROJECT.turns.map((turn) => (
                  <div key={turn.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {turn.speaker} — {turn.role}
                      </span>
                      <span className="font-mono-nums text-xs font-semibold text-amber-700 shrink-0">
                        {turn.minutes} min
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{turn.speechScript}</p>
                    <p className="text-xs text-emerald-800">Dica de palco: {turn.keyCue}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Estrutura dos Slides ({DEMO_SEMINAR_PROJECT.slides.length} slides)
              </h3>
              <div className="divide-y divide-slate-200">
                {DEMO_SEMINAR_PROJECT.slides.map((slide) => (
                  <div key={slide.slideNumber} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <h4 className="font-semibold text-sm text-slate-900">
                      Slide {slide.slideNumber}: {slide.title}
                    </h4>
                    <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                      {slide.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                    <p className="text-xs text-slate-500">Visual sugerido: {slide.visualTip}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

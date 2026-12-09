import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Loader2,
  Presentation,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import type { SeminarProject, UserAccount } from '../shared/types';
import { exportSeminarToPdf } from '../utils/documentExport';

interface SeminarViewProps {
  user: UserAccount;
  onUserUpdated: (user: UserAccount) => void;
  prefill?: { title: string; subject: string; summary: string } | null;
}

export function SeminarView({ onUserUpdated, prefill }: SeminarViewProps) {
  const [title, setTitle] = useState(prefill?.title ?? '');
  const [subject, setSubject] = useState(prefill?.subject ?? 'Apresentação Escolar / Técnica');
  const [totalMinutes, setTotalMinutes] = useState(10);
  const [groupSize, setGroupSize] = useState(3);
  const [sourceSummary, setSourceSummary] = useState(prefill?.summary ?? '');

  const [activeSeminar, setActiveSeminar] = useState<SeminarProject | null>(null);
  const [savedSeminars, setSavedSeminars] = useState<SeminarProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (prefill) {
      setTitle(prefill.title);
      setSubject(prefill.subject);
      setSourceSummary(prefill.summary);
    }
  }, [prefill]);

  useEffect(() => {
    apiRequest<{ seminars: SeminarProject[] }>('/api/seminars')
      .then((res) => {
        setSavedSeminars(res.seminars);
        if (res.seminars.length > 0 && !activeSeminar) {
          setActiveSeminar(res.seminars[0]);
        }
      })
      .catch(() => {});
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (title.trim().length < 3) {
      setErrorMsg('Informe o tema do seminário antes de gerar o roteiro.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ seminar: SeminarProject; user: UserAccount }>(
        '/api/gemini/seminar-generate',
        {
          method: 'POST',
          body: { title, subject, totalMinutes, groupSize, sourceSummary },
        }
      );
      setActiveSeminar(res.seminar);
      setSavedSeminars((prev) => [res.seminar, ...prev]);
      onUserUpdated(res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível gerar o seminário.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!activeSeminar) return;
    const text = [
      `SEMINÁRIO: ${activeSeminar.title}`,
      `${activeSeminar.subject} · ${activeSeminar.totalMinutes} min · ${activeSeminar.groupSize} integrantes`,
      '',
      '=== ROTEIRO DE FALA ===',
      ...activeSeminar.turns.map(
        (t) => `${t.speaker} (${t.minutes} min) — ${t.role}\n${t.speechScript}\nDica: ${t.keyCue}\n`
      ),
      '=== SLIDES ===',
      ...activeSeminar.slides.map(
        (s) =>
          `Slide ${s.slideNumber}: ${s.title}\n${s.bullets.map((b) => `- ${b}`).join('\n')}\nDica visual: ${s.visualTip}\n`
      ),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setErrorMsg('Não foi possível copiar automaticamente.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/seminars/${id}`, { method: 'DELETE' });
      setSavedSeminars((prev) => prev.filter((s) => s.id !== id));
      if (activeSeminar?.id === id) {
        setActiveSeminar(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao excluir seminário.');
    }
  };

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Preparador de Seminários (Roteiro Cronometrado + Slides)
          </h2>
          <p className="text-sm text-slate-600">
            Informe o tema, tempo total da apresentação e número de integrantes para organizar falas e slides.
          </p>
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

        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2 space-y-1.5">
              <label htmlFor="sem-title" className="block text-sm font-medium text-slate-800">
                Tema do Seminário
              </label>
              <input
                id="sem-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Revolução Industrial e Trabalho Técnico no Século XXI"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sem-minutes" className="block text-sm font-medium text-slate-800">
                Tempo total (minutos)
              </label>
              <input
                id="sem-minutes"
                type="number"
                min={3}
                max={45}
                value={totalMinutes}
                onChange={(e) => setTotalMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sem-group" className="block text-sm font-medium text-slate-800">
                Nº de integrantes
              </label>
              <input
                id="sem-group"
                type="number"
                min={1}
                max={8}
                value={groupSize}
                onChange={(e) => setGroupSize(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="sem-subject" className="block text-sm font-medium text-slate-800">
                Disciplina ou Curso
              </label>
              <input
                id="sem-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sem-summary" className="block text-sm font-medium text-slate-800">
                Pontos-chave ou resumo do trabalho (opcional)
              </label>
              <input
                id="sem-summary"
                type="text"
                value={sourceSummary}
                onChange={(e) => setSourceSummary(e.target.value)}
                placeholder="Cole tópicos principais ou observações da turma..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Presentation className="w-4 h-4" />
            )}
            <span>
              {loading ? 'Montando roteiro e slides...' : 'Gerar Roteiro e Slides (1 crédito)'}
            </span>
          </button>
        </form>
      </section>

      {activeSeminar && (
        <section className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500 font-mono-nums">
                {activeSeminar.subject} · {activeSeminar.totalMinutes} min · {activeSeminar.groupSize}{' '}
                integrante(s)
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900">
                {activeSeminar.title}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copiado!' : 'Copiar Tudo'}</span>
              </button>
              <button
                type="button"
                onClick={() => exportSeminarToPdf(activeSeminar)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-600"
              >
                <Download className="w-4 h-4" />
                <span>Baixar PDF</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h4 className="font-display text-lg font-bold text-slate-900">
                Falas Cronometradas
              </h4>
              <div className="divide-y divide-slate-200">
                {activeSeminar.turns.map((turn) => (
                  <div key={turn.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {turn.speaker} — {turn.role}
                      </span>
                      <span className="font-mono-nums text-xs font-bold text-amber-700 shrink-0">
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
              <h4 className="font-display text-lg font-bold text-slate-900">
                Estrutura dos Slides ({activeSeminar.slides.length})
              </h4>
              <div className="divide-y divide-slate-200">
                {activeSeminar.slides.map((slide) => (
                  <div key={slide.slideNumber} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                    <h5 className="font-semibold text-sm text-slate-900">
                      Slide {slide.slideNumber}: {slide.title}
                    </h5>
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
        </section>
      )}

      {savedSeminars.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            Seminários Salvos ({savedSeminars.length})
          </h3>
          <div className="divide-y divide-slate-200">
            {savedSeminars.map((sem) => (
              <div key={sem.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{sem.title}</p>
                  <p className="text-xs text-slate-500 font-mono-nums">
                    {sem.totalMinutes} min · {sem.groupSize} integrantes · {sem.slides.length} slides
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSeminar(sem)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800"
                  >
                    Visualizar
                  </button>
                  <button
                    type="button"
                    aria-label={`Excluir seminário ${sem.title}`}
                    onClick={() => handleDelete(sem.id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

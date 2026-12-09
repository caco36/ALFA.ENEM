import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Unlock, UserPlus } from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import type { DependentOverview, UserAccount } from '../shared/types';

interface ParentDashboardViewProps {
  user: UserAccount;
}

export function ParentDashboardView({ user }: ParentDashboardViewProps) {
  const [dependents, setDependents] = useState<DependentOverview[]>([]);
  const [studentEmailToLink, setStudentEmailToLink] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const loadDependents = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ dependents: DependentOverview[] }>('/api/parent/dependents');
      setDependents(res.dependents);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar dependentes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDependents();
  }, []);

  const handleLinkStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setActionLoading(true);
    try {
      await apiRequest('/api/parent/link-dependent', {
        method: 'POST',
        body: { studentEmail: studentEmailToLink },
      });
      setStudentEmailToLink('');
      setInfoMsg('Estudante vinculado com sucesso ao seu acompanhamento.');
      await loadDependents();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível vincular este estudante.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveLgpd = async (studentId: string) => {
    setErrorMsg('');
    setActionLoading(true);
    try {
      await apiRequest(`/api/parent/dependents/${studentId}/approve-lgpd`, { method: 'PATCH' });
      setInfoMsg('Ciência e consentimento LGPD (Art. 14) registrados.');
      await loadDependents();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao aprovar LGPD.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleTutorLock = async (studentId: string, lock: boolean) => {
    setErrorMsg('');
    setActionLoading(true);
    try {
      await apiRequest(`/api/parent/dependents/${studentId}/tutor-lock`, {
        method: 'PATCH',
        body: { locked: lock, tutorModeEnabled: lock ? true : true },
      });
      setInfoMsg(
        lock
          ? 'Modo Tutor Guiado (Sem Cola) ativado e travado para este estudante.'
          : 'Trava parental removida; o estudante pode alternar o Modo Tutor.'
      );
      await loadDependents();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao alterar trava do Modo Tutor.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="bg-slate-950 text-white rounded-xl p-6 sm:p-8 border border-slate-800 space-y-2">
        <p className="text-xs text-emerald-400 font-medium">
          Painel do Responsável Legal · LGPD Art. 14 · {user.email}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Acompanhamento Pedagógico e Trava do Modo Tutor
        </h1>
        <p className="text-sm text-slate-300 max-w-3xl">
          Acompanhe o histórico do que foi sugerido pela IA versus o que foi escrito pelo estudante, registre ciência para menores de 18 anos e trave o Modo Tutor Anti-Cola quando desejar.
        </p>
      </section>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-900 rounded-lg px-4 py-3 text-sm">
          {errorMsg}
        </div>
      )}
      {infoMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-3 text-sm">
          {infoMsg}
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="font-display text-base font-bold text-slate-900">
          Vincular Estudante por E-mail
        </h2>
        <form onSubmit={handleLinkStudent} className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            required
            value={studentEmailToLink}
            onChange={(e) => setStudentEmailToLink(e.target.value)}
            placeholder="E-mail da conta do estudante"
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={actionLoading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            <span>Vincular Dependente</span>
          </button>
        </form>
      </section>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
          Carregando informações dos dependentes...
        </div>
      ) : dependents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
          Nenhum estudante vinculado ainda. Quando um menor de 18 anos informar seu e-mail ({user.email}) no cadastro, ou quando você vincular acima, ele aparecerá aqui.
        </div>
      ) : (
        <div className="space-y-6">
          {dependents.map(({ student, essays, works, tutorHistory }) => (
            <article
              key={student.id}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <h3 className="font-display text-xl font-bold text-slate-900">{student.name}</h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    {student.email} · {student.studyTrack || 'Ensino Médio'} ·{' '}
                    <span className="font-mono-nums">{student.quotaRemaining} créditos restantes</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {student.isMinor && !student.guardianApproved ? (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleApproveLgpd(student.id)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs sm:text-sm font-semibold hover:bg-amber-400"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Aprovar Ciência LGPD</span>
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Ciência LGPD ativa</span>
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleToggleTutorLock(student.id, !student.tutorLockedByParent)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                      student.tutorLockedByParent
                        ? 'bg-emerald-700 text-white hover:bg-emerald-600'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {student.tutorLockedByParent ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Modo Tutor Travado (Destravar)</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-4 h-4" />
                        <span>Ativar e Travar Modo Tutor</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <p className="text-xs text-slate-500">Redações ENEM</p>
                  <p className="font-mono-nums text-2xl font-bold text-slate-900">{essays.length}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <p className="text-xs text-slate-500">Trabalhos &amp; Relatórios</p>
                  <p className="font-mono-nums text-2xl font-bold text-slate-900">{works.length}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <p className="text-xs text-slate-500">Interações Registradas</p>
                  <p className="font-mono-nums text-2xl font-bold text-slate-900">
                    {tutorHistory.length}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-display text-base font-bold text-slate-900">
                  Histórico: Sugerido pela IA vs. Escrito pelo Estudante
                </h4>
                {tutorHistory.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    Nenhuma interação de escrita registrada até o momento.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {tutorHistory.slice(0, 8).map((entry) => (
                      <div key={entry.id} className="py-3 space-y-2 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{entry.contextTitle}</span>
                          <span className="text-xs text-slate-500">
                            {entry.tutorModeActive ? 'Modo Tutor Ativo' : 'Modo Padrão'} ·{' '}
                            {new Date(entry.createdAt).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                            <p className="text-xs font-semibold text-slate-700 mb-1">
                              Escrito pelo estudante:
                            </p>
                            <p className="text-xs text-slate-600">{entry.studentDraft}</p>
                          </div>
                          <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3">
                            <p className="text-xs font-semibold text-emerald-900 mb-1">
                              Sugestão / Perguntas da IA:
                            </p>
                            <p className="text-xs text-emerald-900">{entry.aiGuidance}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

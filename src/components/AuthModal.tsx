import { useEffect, useState } from 'react';
import { Shield, X } from 'lucide-react';
import { apiRequest, setAuthToken } from '../services/apiClient';
import type { StudyTrack, UserAccount, UserRole } from '../shared/types';

interface AuthModalProps {
  open: boolean;
  initialTab?: 'login' | 'register' | 'admin';
  onClose: () => void;
  onAuthenticated: (user: UserAccount) => void;
}

const STUDY_TRACKS: StudyTrack[] = [
  '1º Ano EM',
  '2º Ano EM',
  '3º Ano EM / Pré-Vestibular',
  'Ensino Técnico (ETEC/IF/SENAI)',
];

export function AuthModal({
  open,
  initialTab = 'login',
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'register' | 'admin'>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state (with LGPD minor protection)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<Exclude<UserRole, 'admin'>>('student');
  const [regTrack, setRegTrack] = useState<StudyTrack>('3º Ano EM / Pré-Vestibular');
  const [isMinor, setIsMinor] = useState(false);
  const [guardianEmail, setGuardianEmail] = useState('');

  // Admin state
  const [adminPassword, setAdminPassword] = useState('');
  const [adminNeedsClaim, setAdminNeedsClaim] = useState(false);

  useEffect(() => {
    setTab(initialTab);
    setError('');
  }, [initialTab, open]);

  useEffect(() => {
    if (!open || tab !== 'admin') return;
    apiRequest<{ needsClaim: boolean; envConfigured: boolean }>('/api/auth/admin-status')
      .then((res) => setAdminNeedsClaim(res.needsClaim))
      .catch(() => setAdminNeedsClaim(false));
  }, [open, tab]);

  if (!open) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/login', {
        method: 'POST',
        body: { email: loginEmail, password: loginPassword },
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (regRole === 'student' && isMinor && !guardianEmail.trim().includes('@')) {
      setError('Para menores de 18 anos (LGPD Art. 14), informe o e-mail do responsável legal.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/register', {
        method: 'POST',
        body: {
          name: regName,
          email: regEmail,
          password: regPassword,
          role: regRole,
          studyTrack: regRole === 'student' ? regTrack : undefined,
          isMinor: regRole === 'student' ? isMinor : false,
          guardianEmail: regRole === 'student' && isMinor ? guardianEmail : undefined,
        },
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir o cadastro.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = adminNeedsClaim ? '/api/auth/admin-claim' : '/api/auth/admin-login';
      const res = await apiRequest<{ token: string; user: UserAccount }>(endpoint, {
        method: 'POST',
        body: { password: adminPassword },
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação administrativa.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 sm:p-7 space-y-5 my-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="auth-modal-title" className="font-display text-xl font-bold text-slate-900">
              Acessar Alfa ENEM — Médio &amp; Técnico
            </h2>
            <p className="text-sm text-slate-600">
              Entre com sua conta de estudante, responsável legal ou administrador.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar janela de acesso"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError('');
            }}
            className={`py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              tab === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError('');
            }}
            className={`py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              tab === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Criar Conta
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('admin');
              setError('');
            }}
            className={`py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              tab === 'admin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Admin SILA
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-900 rounded-lg px-4 py-3 text-sm"
          >
            {error}
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-800">
                E-mail cadastrado
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="seuemail@escola.br"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-800">
                Senha
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Digite sua senha"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? 'Entrando...' : 'Entrar na Plataforma'}
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Perfil de Acesso</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRegRole('student')}
                  className={`py-2 px-3 rounded-lg border text-sm font-medium ${
                    regRole === 'student'
                      ? 'border-amber-500 bg-amber-50 text-slate-950'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Estudante
                </button>
                <button
                  type="button"
                  onClick={() => setRegRole('parent')}
                  className={`py-2 px-3 rounded-lg border text-sm font-medium ${
                    regRole === 'parent'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Pai / Responsável
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="reg-name" className="block text-sm font-medium text-slate-800">
                  Nome completo
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Ex.: Lucas Ferreira"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="block text-sm font-medium text-slate-800">
                  E-mail
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="lucas@escola.br"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            {regRole === 'student' && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="reg-track" className="block text-sm font-medium text-slate-800">
                    Série ou Modalidade
                  </label>
                  <select
                    id="reg-track"
                    value={regTrack}
                    onChange={(e) => setRegTrack(e.target.value as StudyTrack)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {STUDY_TRACKS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMinor}
                      onChange={(e) => setIsMinor(e.target.checked)}
                      className="mt-1 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span className="text-sm text-slate-800">
                      Sou menor de 18 anos (requer ciência e acompanhamento de responsável legal — LGPD Art. 14)
                    </span>
                  </label>

                  {isMinor && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-guardian-email"
                        className="block text-xs font-semibold text-slate-800"
                      >
                        E-mail do pai, mãe ou responsável legal
                      </label>
                      <input
                        id="reg-guardian-email"
                        type="email"
                        required
                        value={guardianEmail}
                        onChange={(e) => setGuardianEmail(e.target.value)}
                        placeholder="responsavel@familia.br"
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <p className="text-xs text-slate-600">
                        Ao criar conta com este mesmo e-mail como Responsável, o vínculo e o controle do Modo Tutor aparecem automaticamente.
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-800">
                Crie uma senha (mínimo 6 caracteres)
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 disabled:opacity-60"
            >
              {loading ? 'Criando conta...' : 'Criar Conta Gratuita'}
            </button>
          </form>
        )}

        {tab === 'admin' && (
          <form onSubmit={handleAdminSubmit} className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex items-start gap-3">
              <Shield className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm text-slate-700">
                {adminNeedsClaim ? (
                  <p>
                    <strong>Primeiro acesso administrativo:</strong> defina abaixo a senha de administrador da sua instância SILA. Depois de configurada, ela será exigida nos próximos acessos.
                  </p>
                ) : (
                  <p>
                    Entre com a senha administrativa configurada para gerenciar planos, vouchers, pagamentos e cotas.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-sm font-medium text-slate-800">
                {adminNeedsClaim ? 'Definir senha de administrador' : 'Senha de administrador'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={6}
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Digite a senha administrativa"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              {loading
                ? 'Validando...'
                : adminNeedsClaim
                  ? 'Configurar e Entrar como Admin'
                  : 'Entrar no Painel Admin'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthModal } from './components/AuthModal';
import { DemoZeroApiView } from './components/DemoZeroApiView';
import { EnemEssayView } from './components/EnemEssayView';
import { LandingView } from './components/LandingView';
import { ParentDashboardView } from './components/ParentDashboardView';
import { PlansVoucherView } from './components/PlansVoucherView';
import { SchoolWorkView } from './components/SchoolWorkView';
import { SeminarView } from './components/SeminarView';
import { type AppSection, TopBar } from './components/TopBar';
import { apiRequest, setAuthToken } from './services/apiClient';
import type {
  AdminSettings,
  CommercialPlan,
  PublicAppConfig,
  SchoolWorkProject,
  UserAccount,
} from './shared/types';

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'exemplo';
      }
    }
    return 'inicio';
  });

  const [user, setUser] = useState<UserAccount | null>(null);
  const [plans, setPlans] = useState<CommercialPlan[]>([]);
  const [paymentSettings, setPaymentSettings] = useState<AdminSettings | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [tutorNotice, setTutorNotice] = useState('');
  const [seminarPrefill, setSeminarPrefill] = useState<{
    title: string;
    subject: string;
    summary: string;
  } | null>(null);

  useEffect(() => {
    apiRequest<PublicAppConfig>('/api/public/config')
      .then((res) => {
        setPlans(res.plans);
        setPaymentSettings(res.paymentSettings);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeSection]);

  const handleOpenAuth = (defaultTab: 'login' | 'register' = 'login') => {
    setAuthTab(defaultTab);
    setAuthModalOpen(true);
  };

  const handleAuthenticated = (loggedUser: UserAccount) => {
    setUser(loggedUser);
    if (loggedUser.role === 'parent') {
      setActiveSection('responsavel');
    } else if (loggedUser.role === 'admin') {
      setActiveSection('admin');
    } else {
      setActiveSection('redacao');
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setActiveSection('inicio');
  };

  const handleToggleTutorMode = async () => {
    if (!user) return;
    setTutorNotice('');
    try {
      const res = await apiRequest<{ user: UserAccount }>('/api/me/tutor-mode', {
        method: 'PATCH',
        body: { enabled: !user.tutorModeEnabled },
      });
      setUser(res.user);
    } catch (err) {
      setTutorNotice(
        err instanceof Error ? err.message : 'Não foi possível alterar o Modo Tutor.'
      );
    }
  };

  const handleSendWorkToSeminar = (work: SchoolWorkProject) => {
    const summary = work.sections
      .map((s) => `${s.title}: ${s.content.slice(0, 180)}`)
      .filter(Boolean)
      .join(' | ');
    setSeminarPrefill({
      title: work.title || 'Seminário do Projeto Escolar',
      subject: work.subject,
      summary,
    });
    setActiveSection('seminarios');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        user={user}
        onOpenAuth={() => handleOpenAuth('login')}
        onLogout={handleLogout}
      />

      {/* Barra de Status do Estudante (Cota + Modo Tutor Anti-Cola) */}
      {user && user.role === 'student' && (
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-700">
              <span className="font-semibold text-slate-900">{user.name}</span>
              <span aria-hidden="true">·</span>
              <span>{user.studyTrack || 'Ensino Médio'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums font-semibold text-amber-700">
                {user.quotaRemaining} créditos de IA disponíveis
              </span>
              {user.isMinor && !user.guardianApproved && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-800 font-medium">
                    Aguardando ciência do responsável ({user.guardianEmail})
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={user.tutorModeEnabled}
                onClick={handleToggleTutorMode}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  user.tutorModeEnabled
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-slate-100 border-slate-300 text-slate-700'
                }`}
              >
                {user.tutorLockedByParent ? (
                  <Lock className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                )}
                <span>
                  Modo Tutor Guiado (Sem Cola): {user.tutorModeEnabled ? 'Ativo' : 'Desligado'}
                  {user.tutorLockedByParent ? ' (Travado)' : ''}
                </span>
              </button>
            </div>
          </div>
          {tutorNotice && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 text-xs text-red-700">
              {tutorNotice}
            </div>
          )}
        </div>
      )}

      <main className="flex-1">
        {activeSection === 'inicio' && (
          <LandingView
            plans={plans}
            paymentSettings={paymentSettings}
            onExploreDemo={() => setActiveSection('exemplo')}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {activeSection === 'exemplo' && (
          <DemoZeroApiView onOpenAuth={() => handleOpenAuth('register')} />
        )}

        {activeSection === 'planos' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <PlansVoucherView
              user={user}
              plans={plans}
              paymentSettings={paymentSettings}
              onUserUpdated={setUser}
              onOpenAuth={() => handleOpenAuth('login')}
            />
          </div>
        )}

        {activeSection === 'redacao' && user && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <EnemEssayView user={user} onUserUpdated={setUser} />
          </div>
        )}

        {activeSection === 'trabalhos' && user && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <SchoolWorkView
              user={user}
              onUserUpdated={setUser}
              onSendToSeminar={handleSendWorkToSeminar}
            />
          </div>
        )}

        {activeSection === 'seminarios' && user && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <SeminarView user={user} onUserUpdated={setUser} prefill={seminarPrefill} />
          </div>
        )}

        {activeSection === 'responsavel' && user?.role === 'parent' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <ParentDashboardView user={user} />
          </div>
        )}

        {activeSection === 'admin' && user?.role === 'admin' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <AdminDashboardView />
          </div>
        )}
      </main>

      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p>Alfa ENEM — Médio &amp; Técnico · Ecossistema SILA / Letra Alfa</p>
          <p>Proteção de dados escolares e menores em conformidade com a LGPD (Art. 14)</p>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        initialTab={authTab}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}

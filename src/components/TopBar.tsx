import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { UserAccount } from '../shared/types';

export type AppSection =
  | 'inicio'
  | 'exemplo'
  | 'redacao'
  | 'trabalhos'
  | 'seminarios'
  | 'planos'
  | 'responsavel'
  | 'admin';

interface TopBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  user: UserAccount | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function TopBar({ activeSection, onNavigate, user, onOpenAuth, onLogout }: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: AppSection; label: string }> = !user
    ? [
        { id: 'inicio', label: 'Início' },
        { id: 'exemplo', label: 'Exemplo 0-API' },
        { id: 'planos', label: 'Planos' },
      ]
    : user.role === 'parent'
      ? [
          { id: 'responsavel', label: 'Painel Familiar' },
          { id: 'exemplo', label: 'Exemplo 0-API' },
          { id: 'planos', label: 'Planos' },
        ]
      : user.role === 'admin'
        ? [
            { id: 'admin', label: 'Administração' },
            { id: 'exemplo', label: 'Exemplo 0-API' },
            { id: 'planos', label: 'Planos' },
          ]
        : [
            { id: 'redacao', label: 'Redação ENEM' },
            { id: 'trabalhos', label: 'Trabalhos ABNT' },
            { id: 'seminarios', label: 'Seminários' },
            { id: 'planos', label: 'Planos' },
            { id: 'exemplo', label: 'Exemplo' },
          ];

  const handleSelect = (id: AppSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950 text-slate-100 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zona 1: Marca em linha única */}
        <button
          type="button"
          onClick={() => handleSelect(user ? navItems[0].id : 'inicio')}
          className="text-left font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-amber-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
        >
          Alfa ENEM · Médio &amp; Técnico
        </button>

        {/* Zona 2: Links de navegação em linha única */}
        <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isActive
                    ? 'text-amber-400 border-amber-400'
                    : 'text-slate-300 border-transparent hover:text-white hover:border-slate-500'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zona 3: 1 ação primária */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              className="hidden md:inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-slate-800 text-slate-100 border border-slate-700 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              Sair ({user.name.split(' ')[0]})
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden md:inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              Entrar ou Criar Conta
            </button>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-3 space-y-2">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-900 text-amber-400'
                      : 'text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="pt-2 border-t border-slate-800">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  setMobileMenuOpen(false);
                }}
                className="w-full px-4 py-2.5 text-sm font-semibold rounded-lg bg-slate-800 text-white hover:bg-slate-700"
              >
                Sair da conta ({user.name.split(' ')[0]})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onOpenAuth();
                  setMobileMenuOpen(false);
                }}
                className="w-full px-4 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400"
              >
                Entrar ou Criar Conta
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

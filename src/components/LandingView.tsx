import { useState } from 'react';
import { ArrowRight, BookOpenCheck, Check, FileText, Presentation, ShieldCheck } from 'lucide-react';
import type { CommercialPlan, AdminSettings } from '../shared/types';
import { formatCurrencyBRL } from '../utils/essayMetrics';

interface LandingViewProps {
  plans: CommercialPlan[];
  paymentSettings: AdminSettings | null;
  onExploreDemo: () => void;
  onOpenAuth: (defaultTab?: 'login' | 'register') => void;
}

export function LandingView({
  plans,
  paymentSettings,
  onExploreDemo,
  onOpenAuth,
}: LandingViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="bg-slate-50 text-slate-900">
      {/* Hero Section: Grafite / Azul-Noite com destaques em âmbar e esmeralda */}
      <section className="bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-5 sm:space-y-6">
            <p className="text-xs sm:text-sm font-medium text-amber-300 tracking-wide">
              Ecossistema SILA / Letra Alfa · Protagonista ENEM + Base Médio e Técnico (ETEC/IF/SENAI)
            </p>
            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance text-white">
              Alfa ENEM — Médio &amp; Técnico: conquiste sua nota no ENEM e resolva seus entregáveis escolares
            </h1>
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Treine Redação ENEM (0 a 1000 nas 5 competências) com análise de desvios, repertório sociocultural e plano prático de evolução — com base integrada para Relatório de Estágio Técnico, Projeto de Feira, Trabalho ABNT e Seminários.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onExploreDemo}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm sm:text-base hover:bg-amber-400 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <span>Explorar Exemplo ENEM + Relatório (0 API)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-slate-900 text-slate-100 border border-slate-700 font-semibold text-sm sm:text-base hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                Criar Conta Gratuita
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-400">
              Visitantes podem abrir uma Redação ENEM nota 920 corrigida e um Relatório Técnico pronto para exportar em PDF/DOCX sem cadastro e sem gastar API.
            </p>
          </div>

          <div className="lg:col-span-5 flex">
            <div className="w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-900 min-h-[260px]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_alfa_estudos_1796775288314.jpg"
                  alt="Estudantes do Ensino Médio e Técnico colaborando em mesa de estudos com luminárias âmbar"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full p-8 flex flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950">
                  <BookOpenCheck className="w-10 h-10 text-amber-400" />
                  <div>
                    <p className="font-display text-xl font-semibold text-white">
                      Plataforma Educacional Letra Alfa
                    </p>
                    <p className="text-sm text-slate-300 mt-1">
                      Redação ENEM · Trabalhos ABNT · Seminários · Proteção LGPD
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Faixa de 4 Módulos Principais */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-b border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <BookOpenCheck className="w-6 h-6 text-amber-600" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Redação ENEM (C1 a C5)
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Temas atuais, contagem de 7 a 30 linhas, nota de 0 a 1000 detalhada por competência e plano prático de evolução.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <FileText className="w-6 h-6 text-emerald-700" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Trabalhos &amp; Relatórios ABNT
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              4 formatos (1º–3º EM, ETEC/IF/SENAI, Feira de Ciências e Resumo Crítico) com exportação determinística em PDF A4 e DOCX.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <Presentation className="w-6 h-6 text-amber-600" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Preparador de Seminários
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Roteiro cronometrado por integrante em minutos e estrutura de slides com tópicos curtos e dicas visuais.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <ShieldCheck className="w-6 h-6 text-emerald-700" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Modo Tutor &amp; LGPD
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tutoria anti-cola com perguntas norteadoras, aprovação de responsável para menores de 18 anos e trava parental.
            </p>
          </div>
        </div>
      </section>

      {/* Planos Comerciais */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Planos para Estudantes e Famílias
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Comece gratuitamente com créditos experimentais ou ative pacotes via voucher, PIX, WhatsApp ou link de pagamento externo.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isHighlighted = plan.id === 'plan-10-enem';
            return (
              <div
                key={plan.id}
                className={`rounded-xl p-6 flex flex-col justify-between border ${
                  isHighlighted
                    ? 'bg-slate-950 text-white border-slate-800'
                    : 'bg-white text-slate-900 border-slate-200'
                }`}
              >
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p
                      className={`text-xs font-medium ${
                        isHighlighted ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {plan.audience}
                    </p>
                    <h3 className="font-display text-xl font-bold">{plan.name}</h3>
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-nums text-3xl font-bold">
                      {plan.priceCents === 0 ? 'R$ 0,00' : formatCurrencyBRL(plan.priceCents)}
                    </span>
                    <span
                      className={`text-xs ${
                        isHighlighted ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {plan.billingLabel}
                    </span>
                  </div>

                  <p
                    className={`text-sm leading-relaxed ${
                      isHighlighted ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    {plan.description}
                  </p>

                  <ul className="space-y-2 pt-2 border-t border-slate-700/20">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-sm">
                        <Check
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            isHighlighted ? 'text-emerald-400' : 'text-emerald-600'
                          }`}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-6">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${
                      isHighlighted
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    Começar Agora
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {paymentSettings && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-display text-base font-semibold text-slate-900">
                Atendimento direto e liberação por Voucher SILA
              </p>
              <p className="text-sm text-slate-600">{paymentSettings.supportNote}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0"
            >
              Já tenho conta ou Voucher
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

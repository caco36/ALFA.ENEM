import { useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, Ticket } from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import type { AdminSettings, CommercialPlan, UserAccount } from '../shared/types';
import { formatCurrencyBRL } from '../utils/essayMetrics';

interface PlansVoucherViewProps {
  user: UserAccount | null;
  plans: CommercialPlan[];
  paymentSettings: AdminSettings | null;
  onUserUpdated: (user: UserAccount) => void;
  onOpenAuth: () => void;
}

export function PlansVoucherView({
  user,
  plans,
  paymentSettings,
  onUserUpdated,
  onOpenAuth,
}: PlansVoucherViewProps) {
  const [voucherCode, setVoucherCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedPix, setCopiedPix] = useState(false);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    if (!user) {
      onOpenAuth();
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; user: UserAccount }>('/api/vouchers/redeem', {
        method: 'POST',
        body: { code: voucherCode },
      });
      onUserUpdated(res.user);
      setStatusMsg(res.message);
      setVoucherCode('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível validar este voucher.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyPix = async () => {
    if (!paymentSettings?.pixKey) return;
    try {
      await navigator.clipboard.writeText(paymentSettings.pixKey);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2500);
    } catch {
      setErrorMsg('Copie manualmente a chave PIX exibida.');
    }
  };

  const whatsappHref = paymentSettings?.whatsappNumber
    ? `https://wa.me/${paymentSettings.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
        'Olá! Quero contratar um plano ou liberar voucher no Alfa Médio, ENEM & Técnico.'
      )}`
    : '#';

  const safeExternalPaymentUrl =
    paymentSettings?.externalPaymentUrl &&
    /^https?:\/\//i.test(paymentSettings.externalPaymentUrl)
      ? paymentSettings.externalPaymentUrl
      : '';

  return (
    <div className="space-y-8">
      {/* Resgate de Voucher */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Ativar Voucher ou Código Promocional
            </h2>
            <p className="text-sm text-slate-600">
              Possui um código recebido via PIX, WhatsApp ou escola parceira? Resgate abaixo para liberar créditos imediatamente.
            </p>
          </div>
          <Ticket className="w-6 h-6 text-amber-600 shrink-0" />
        </div>

        {statusMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-3 text-sm">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-900 rounded-lg px-4 py-3 text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleRedeem} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={voucherCode}
            onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
            placeholder="Digite o código (ex.: ALFA10ENEM)"
            className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-nums uppercase"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? 'Validando...' : user ? 'Ativar Voucher' : 'Entrar para Resgatar'}
          </button>
        </form>
      </section>

      {/* Grade de Planos */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <p className="text-xs text-slate-500">{plan.audience}</p>
              <h3 className="font-display text-lg font-bold text-slate-900">{plan.name}</h3>
              <p className="font-mono-nums text-2xl font-bold text-slate-950">
                {plan.priceCents === 0 ? 'R$ 0,00' : formatCurrencyBRL(plan.priceCents)}{' '}
                <span className="text-xs font-normal text-slate-500">{plan.billingLabel}</span>
              </p>
              <p className="text-sm text-slate-600">{plan.description}</p>
              <ul className="space-y-1.5 pt-2 text-sm text-slate-700">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {safeExternalPaymentUrl && plan.priceCents > 0 && (
              <a
                href={safeExternalPaymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                <span>{paymentSettings?.externalPaymentLabel || 'Contratar Plano'}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        ))}
      </section>

      {/* PIX e WhatsApp configurados pelo Admin */}
      {paymentSettings && (
        <section className="bg-slate-950 text-white rounded-xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 border border-slate-800">
          <div className="space-y-2">
            <h3 className="font-display text-lg font-bold text-white">
              Pagamento Direto via PIX
            </h3>
            <p className="text-sm text-slate-300">
              Favorecido: {paymentSettings.pixReceiverName}
            </p>
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5">
              <span className="font-mono-nums text-sm text-amber-300 flex-1 truncate">
                {paymentSettings.pixKey}
              </span>
              <button
                type="button"
                onClick={handleCopyPix}
                className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-amber-300"
              >
                {copiedPix ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedPix ? 'Copiada' : 'Copiar Chave'}</span>
              </button>
            </div>
            <p className="text-xs text-slate-400">{paymentSettings.supportNote}</p>
          </div>

          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-white">
                Atendimento via WhatsApp
              </h3>
              <p className="text-sm text-slate-300">
                Envie seu comprovante ou tire dúvidas sobre planos escolares e familiares.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Abrir WhatsApp</span>
              </a>
              {safeExternalPaymentUrl && (
                <a
                  href={safeExternalPaymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400"
                >
                  <span>{paymentSettings.externalPaymentLabel}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

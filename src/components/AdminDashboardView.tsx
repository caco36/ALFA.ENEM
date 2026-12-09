import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import type { AdminSettings, CommercialPlan, UserAccount, VoucherCode } from '../shared/types';
import { formatCurrencyBRL } from '../utils/essayMetrics';

export function AdminDashboardView() {
  const [driver, setDriver] = useState<'json' | 'mysql'>('json');
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [plans, setPlans] = useState<CommercialPlan[]>([]);
  const [vouchers, setVouchers] = useState<VoucherCode[]>([]);
  const [settings, setSettings] = useState<AdminSettings | null>(null);

  // Novo voucher
  const [newVoucherCode, setNewVoucherCode] = useState('');
  const [newVoucherPlanId, setNewVoucherPlanId] = useState('plan-10-enem');
  const [newVoucherBonus, setNewVoucherBonus] = useState(10);
  const [newVoucherMaxUses, setNewVoucherMaxUses] = useState(20);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        driver: 'json' | 'mysql';
        users: UserAccount[];
        plans: CommercialPlan[];
        vouchers: VoucherCode[];
        settings: AdminSettings;
      }>('/api/admin/overview');
      setDriver(res.driver);
      setUsers(res.users);
      setPlans(res.plans);
      setVouchers(res.vouchers);
      setSettings(res.settings);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar dados administrativos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleSavePlan = async (plan: CommercialPlan) => {
    setErrorMsg('');
    setStatusMsg('');
    setSaving(true);
    try {
      await apiRequest(`/api/admin/plans/${plan.id}`, { method: 'PUT', body: plan });
      setStatusMsg(`Plano "${plan.name}" atualizado com sucesso.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar plano.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setSaving(true);
    try {
      const res = await apiRequest<{ voucher: VoucherCode }>('/api/admin/vouchers', {
        method: 'POST',
        body: {
          code: newVoucherCode,
          planId: newVoucherPlanId,
          quotaBonus: newVoucherBonus,
          maxUses: newVoucherMaxUses,
        },
      });
      setVouchers((prev) => [res.voucher, ...prev]);
      setNewVoucherCode('');
      setStatusMsg(`Voucher ${res.voucher.code} criado.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao criar voucher.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVoucher = async (id: string) => {
    try {
      await apiRequest(`/api/admin/vouchers/${id}`, { method: 'DELETE' });
      setVouchers((prev) => prev.filter((v) => v.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao remover voucher.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setErrorMsg('');
    setStatusMsg('');
    setSaving(true);
    try {
      const res = await apiRequest<{ settings: AdminSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: settings,
      });
      setSettings(res.settings);
      setStatusMsg('Configurações de PIX, WhatsApp e link de pagamento salvas.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateUserQuota = async (userId: string, quotaRemaining: number) => {
    setErrorMsg('');
    try {
      const res = await apiRequest<{ user: UserAccount }>(`/api/admin/users/${userId}/quota`, {
        method: 'PATCH',
        body: { quotaRemaining },
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
      setStatusMsg(`Cota de ${res.user.name} ajustada para ${res.user.quotaRemaining} créditos.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao atualizar cota.');
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
        Carregando painel administrativo SILA...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="bg-slate-950 text-white rounded-xl p-6 sm:p-8 border border-slate-800 space-y-2">
        <p className="text-xs text-amber-300 font-medium">
          Painel Comercial e Operacional SILA · Repositório ativo: {driver === 'mysql' ? 'MySQL Unificado' : 'JSON Local (Pronto para MySQL)'}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Administração de Planos, Vouchers e Pagamentos
        </h1>
        <p className="text-sm text-slate-300">
          Ajuste preços, gere códigos de liberação, configure PIX/WhatsApp/Mercado Pago ou Asaas e controle cotas de usuários.
        </p>
      </section>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-900 rounded-lg px-4 py-3 text-sm">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-3 text-sm">
          {statusMsg}
        </div>
      )}

      {/* Configurações PIX, WhatsApp e Link Externo */}
      {settings && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Configurações de Pagamento e Atendimento (PIX / WhatsApp / Mercado Pago / Asaas)
          </h2>
          <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="adm-pix" className="block text-xs font-semibold text-slate-700">
                Chave PIX
              </label>
              <input
                id="adm-pix"
                type="text"
                value={settings.pixKey}
                onChange={(e) => setSettings({ ...settings, pixKey: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="adm-pix-name" className="block text-xs font-semibold text-slate-700">
                Nome do Favorecido PIX
              </label>
              <input
                id="adm-pix-name"
                type="text"
                value={settings.pixReceiverName}
                onChange={(e) => setSettings({ ...settings, pixReceiverName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="adm-whats" className="block text-xs font-semibold text-slate-700">
                WhatsApp Comercial (somente números com DDI/DDD)
              </label>
              <input
                id="adm-whats"
                type="text"
                value={settings.whatsappNumber}
                onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="adm-ext-url" className="block text-xs font-semibold text-slate-700">
                Link de Pagamento Externo (Mercado Pago / Asaas)
              </label>
              <input
                id="adm-ext-url"
                type="url"
                value={settings.externalPaymentUrl}
                onChange={(e) => setSettings({ ...settings, externalPaymentUrl: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="adm-ext-label" className="block text-xs font-semibold text-slate-700">
                Texto do Botão de Pagamento
              </label>
              <input
                id="adm-ext-label"
                type="text"
                value={settings.externalPaymentLabel}
                onChange={(e) => setSettings({ ...settings, externalPaymentLabel: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="adm-note" className="block text-xs font-semibold text-slate-700">
                Orientação aos Pais e Alunos
              </label>
              <input
                id="adm-note"
                type="text"
                value={settings.supportNote}
                onChange={(e) => setSettings({ ...settings, supportNote: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                <Save className="w-4 h-4" />
                <span>Salvar Configurações Comerciais</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Planos Configuráveis */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">Planos Comerciais</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {plans.map((plan) => (
            <div key={plan.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">Nome do Plano</label>
                <input
                  type="text"
                  value={plan.name}
                  onChange={(e) =>
                    setPlans((prev) =>
                      prev.map((p) => (p.id === plan.id ? { ...p, name: e.target.value } : p))
                    )
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-600">
                    Valor (centavos: {formatCurrencyBRL(plan.priceCents)})
                  </label>
                  <input
                    type="number"
                    value={plan.priceCents}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((p) =>
                          p.id === plan.id ? { ...p, priceCents: Number(e.target.value) } : p
                        )
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-mono-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-600">Créditos IA</label>
                  <input
                    type="number"
                    value={plan.quotaCredits}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((p) =>
                          p.id === plan.id ? { ...p, quotaCredits: Number(e.target.value) } : p
                        )
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-mono-nums"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">Rótulo de Cobrança</label>
                <input
                  type="text"
                  value={plan.billingLabel}
                  onChange={(e) =>
                    setPlans((prev) =>
                      prev.map((p) =>
                        p.id === plan.id ? { ...p, billingLabel: e.target.value } : p
                      )
                    )
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSavePlan(plan)}
                className="w-full py-2 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Salvar Plano
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Vouchers */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Vouchers e Códigos de Liberação
        </h2>
        <form onSubmit={handleCreateVoucher} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={newVoucherCode}
            onChange={(e) => setNewVoucherCode(e.target.value.toUpperCase())}
            placeholder="Código (ex.: ENEM2026)"
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-nums uppercase"
          />
          <select
            value={newVoucherPlanId}
            onChange={(e) => setNewVoucherPlanId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            value={newVoucherBonus}
            onChange={(e) => setNewVoucherBonus(Number(e.target.value))}
            placeholder="Créditos"
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-nums"
          />
          <input
            type="number"
            min={1}
            value={newVoucherMaxUses}
            onChange={(e) => setNewVoucherMaxUses(Number(e.target.value))}
            placeholder="Limite de usos"
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-nums"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400"
          >
            <Plus className="w-4 h-4" />
            <span>Gerar Voucher</span>
          </button>
        </form>

        <div className="divide-y divide-slate-200">
          {vouchers.map((v) => (
            <div key={v.id} className="py-3 flex items-center justify-between gap-3 text-sm">
              <div>
                <span className="font-mono-nums font-bold text-slate-900">{v.code}</span>
                <span className="text-slate-600 ml-3">
                  +{v.quotaBonus} créditos · Usos: {v.usedCount}/{v.maxUses}
                </span>
              </div>
              <button
                type="button"
                aria-label={`Remover voucher ${v.code}`}
                onClick={() => handleDeleteVoucher(v.id)}
                className="p-2 rounded-lg text-slate-500 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Usuários e Cotas */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Contas Cadastradas e Cotas ({users.length})
        </h2>
        {users.length === 0 ? (
          <p className="text-sm text-slate-600">Nenhum estudante ou responsável cadastrado ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-4">Nome</th>
                  <th className="py-2 pr-4">Perfil</th>
                  <th className="py-2 pr-4">LGPD</th>
                  <th className="py-2 pr-4">Usados</th>
                  <th className="py-2 pr-4">Créditos Disponíveis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-700">
                      {u.role === 'student' ? `Estudante (${u.studyTrack || 'EM'})` : 'Responsável'}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-700">
                      {u.isMinor
                        ? u.guardianApproved
                          ? 'Menor · Aprovado'
                          : 'Menor · Aguardando'
                        : 'Maior'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-nums">{u.quotaUsed}</td>
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-nums font-bold">{u.quotaRemaining}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateUserQuota(u.id, u.quotaRemaining + 10)}
                          className="px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold hover:bg-slate-50"
                        >
                          +10 créditos
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

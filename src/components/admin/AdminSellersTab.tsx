import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Link2,
  Plus,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { CnpjPortfolioEntry, Seller } from '../../types';
import {
  formatWhatsAppDisplay,
  normalizeSellerCode,
  normalizeWhatsappNumber,
} from '../../utils/format';

interface AdminSellersTabProps {
  sellers: Seller[];
  cnpjPortfolio: CnpjPortfolioEntry[];
  onSaveSellers: (sellers: Seller[]) => void;
}

interface SellerFormState {
  id: string;
  name: string;
  code: string;
  whatsappNumber: string;
  active: boolean;
}

const EMPTY_SELLER_FORM: SellerFormState = {
  id: '',
  name: '',
  code: '',
  whatsappNumber: '',
  active: true,
};

export const AdminSellersTab: React.FC<AdminSellersTabProps> = ({
  sellers,
  cnpjPortfolio,
  onSaveSellers,
}) => {
  const [form, setForm] = useState<SellerFormState>(EMPTY_SELLER_FORM);
  const [isEditing, setIsEditing] = useState(false);
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const portfolioCountByCode = useMemo(() => {
    const counts: Record<string, number> = {};
    cnpjPortfolio.forEach((entry) => {
      const code = normalizeSellerCode(entry.sellerCode);
      counts[code] = (counts[code] || 0) + 1;
    });
    return counts;
  }, [cnpjPortfolio]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 2500);
  };

  const resetForm = () => {
    setForm(EMPTY_SELLER_FORM);
    setIsEditing(false);
    setFormError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = form.name.trim();
    const cleanCode = normalizeSellerCode(form.code);
    const cleanPhone = normalizeWhatsappNumber(form.whatsappNumber);

    if (cleanName.length < 2) {
      setFormError('Informe o nome completo do vendedor.');
      return;
    }

    if (!cleanCode || cleanCode.length < 2) {
      setFormError(
        'Informe um código de link válido sem espaços (ex: carlos, maria01).'
      );
      return;
    }

    if (cleanPhone.length < 12) {
      setFormError(
        'Informe um WhatsApp válido com DDD (ex: 13991234567 ou 5513991234567).'
      );
      return;
    }

    const duplicate = sellers.find(
      (s) => s.code === cleanCode && (!isEditing || s.id !== form.id)
    );
    if (duplicate) {
      setFormError(
        `O código "${cleanCode}" já está sendo usado pelo vendedor ${duplicate.name}.`
      );
      return;
    }

    if (isEditing) {
      const updated = sellers.map((s) =>
        s.id === form.id
          ? {
              ...s,
              name: cleanName,
              code: cleanCode,
              whatsappNumber: cleanPhone,
              active: form.active,
            }
          : s
      );
      onSaveSellers(updated);
      showToast('Vendedor atualizado com sucesso');
    } else {
      const newSeller: Seller = {
        id: `seller-${Date.now().toString(36)}`,
        name: cleanName,
        code: cleanCode,
        whatsappNumber: cleanPhone,
        active: form.active,
        createdAt: new Date().toISOString(),
      };
      onSaveSellers([newSeller, ...sellers]);
      showToast('Vendedor cadastrado com sucesso');
    }

    resetForm();
  };

  const handleEdit = (seller: Seller) => {
    setFormError('');
    setIsEditing(true);
    setForm({
      id: seller.id,
      name: seller.name,
      code: seller.code,
      whatsappNumber: seller.whatsappNumber,
      active: seller.active,
    });
  };

  const handleToggleActive = (sellerId: string) => {
    const updated = sellers.map((s) =>
      s.id === sellerId ? { ...s, active: !s.active } : s
    );
    onSaveSellers(updated);
    showToast('Status do vendedor atualizado');
  };

  const handleDelete = (sellerId: string) => {
    if (confirmDeleteId !== sellerId) {
      setConfirmDeleteId(sellerId);
      return;
    }
    onSaveSellers(sellers.filter((s) => s.id !== sellerId));
    setConfirmDeleteId(null);
    if (isEditing && form.id === sellerId) {
      resetForm();
    }
    showToast('Vendedor removido');
  };

  const getExclusiveUrl = (code: string) => {
    const base = window.location.origin;
    return `${base}/?v=${code}`;
  };

  const handleCopyLink = async (seller: Seller) => {
    const url = getExclusiveUrl(seller.code);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(seller.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const previewCode = normalizeSellerCode(form.code);

  return (
    <div className="space-y-5">
      {/* Add / Edit Seller Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#162A63] uppercase flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0099D6]" />
              <span>
                {isEditing
                  ? `Editar Vendedor · ${form.name}`
                  : 'Cadastrar Novo Vendedor e Link Exclusivo'}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cada vendedor recebe um link próprio (<code className="font-mono-tabular">/?v=codigo</code>) que salva a origem do lojista no navegador e direciona o WhatsApp exclusivamente para ele.
            </p>
          </div>

          {feedback && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
              <Check className="w-3.5 h-3.5" />
              {feedback}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <label
              htmlFor="seller-name"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nome do Vendedor *
            </label>
            <input
              id="seller-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex: Carlos Eduardo"
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            />
          </div>

          <div>
            <label
              htmlFor="seller-code"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Código do Link (sem espaços) *
            </label>
            <input
              id="seller-code"
              type="text"
              required
              value={form.code}
              onChange={(e) =>
                setForm({
                  ...form,
                  code: normalizeSellerCode(e.target.value),
                })
              }
              placeholder="Ex: carlos"
              className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            />
            {previewCode && (
              <p className="text-[11px] text-[#0099D6] font-mono-tabular mt-1 truncate">
                Link: /?v={previewCode}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="seller-whatsapp"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              WhatsApp com DDD *
            </label>
            <input
              id="seller-whatsapp"
              type="text"
              inputMode="tel"
              required
              value={form.whatsappNumber}
              onChange={(e) =>
                setForm({ ...form, whatsappNumber: e.target.value })
              }
              placeholder="Ex: 13991234567 ou 5513991234567"
              className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            />
            {normalizeWhatsappNumber(form.whatsappNumber).length >= 12 && (
              <p className="text-[11px] text-slate-500 mt-1">
                Exibição:{' '}
                <strong>
                  {formatWhatsAppDisplay(
                    normalizeWhatsappNumber(form.whatsappNumber)
                  )}
                </strong>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="w-4 h-4 accent-[#10B981]"
            />
            Vendedor ativo para receber cotações
          </label>

          <div className="flex items-center gap-2">
            {isEditing && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Cancelar</span>
              </button>
            )}

            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isEditing ? 'Salvar Alterações' : 'Cadastrar Vendedor'}</span>
            </button>
          </div>
        </div>

        {formError && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {formError}
          </p>
        )}
      </form>

      {/* Sellers List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F1F5F9] border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#162A63]">
            Vendedores Cadastrados ({sellers.length})
          </h3>
          <span className="text-[11px] text-slate-500">
            Copie o link exclusivo para envio aos clientes
          </span>
        </div>

        {sellers.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <Users className="w-8 h-8 mx-auto text-slate-400" />
            <p className="font-display text-sm font-bold text-[#162A63]">
              Nenhum vendedor cadastrado ainda
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Cadastre seus vendedores acima para gerar links exclusivos (/?v=codigo)
              e vincular carteiras de CNPJ sem conflitos.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {sellers.map((seller) => {
              const portfolioCount = portfolioCountByCode[seller.code] || 0;
              const isCopied = copiedId === seller.id;
              const isConfirming = confirmDeleteId === seller.id;

              return (
                <div
                  key={seller.id}
                  className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                    !seller.active ? 'bg-slate-50 opacity-75' : 'hover:bg-slate-50/50'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-extrabold text-[#162A63]">
                        {seller.name}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#0B193C] text-[#FACC15] font-mono-tabular text-[11px] font-bold">
                        ?v={seller.code}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          seller.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {seller.active ? 'Ativo' : 'Inativo'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-[#162A63] border border-sky-200 text-[11px] font-semibold">
                        {portfolioCount}{' '}
                        {portfolioCount === 1 ? 'CNPJ na carteira' : 'CNPJs na carteira'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>
                        WhatsApp:{' '}
                        <strong className="font-mono-tabular text-[#0B193C]">
                          {formatWhatsAppDisplay(seller.whatsappNumber)}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-slate-500 truncate">
                        <Link2 className="w-3.5 h-3.5 text-[#0099D6] shrink-0" />
                        {getExclusiveUrl(seller.code)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(seller)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isCopied
                          ? 'bg-[#10B981] text-white'
                          : 'bg-[#162A63] hover:bg-[#0B193C] text-white'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Link Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#FACC15]" />
                          <span>Copiar Link Exclusivo</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleActive(seller.id)}
                      title={seller.active ? 'Desativar vendedor' : 'Ativar vendedor'}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {seller.active ? (
                        <UserCheck className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <UserX className="w-4 h-4 text-slate-500" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEdit(seller)}
                      title="Editar vendedor"
                      className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-[#162A63] hover:bg-sky-50 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Editar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(seller.id)}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        isConfirming
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'border-slate-200 text-rose-600 hover:bg-rose-50'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                      {isConfirming && <span>Confirmar</span>}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

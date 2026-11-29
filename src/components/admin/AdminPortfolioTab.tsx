import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  FileSpreadsheet,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { CnpjPortfolioEntry, Seller } from '../../types';
import {
  formatCnpjMask,
  isValidCnpj,
  normalizeCnpjDigits,
  normalizeSellerCode,
} from '../../utils/format';

interface AdminPortfolioTabProps {
  cnpjPortfolio: CnpjPortfolioEntry[];
  sellers: Seller[];
  onSavePortfolio: (entries: CnpjPortfolioEntry[]) => void;
}

export const AdminPortfolioTab: React.FC<AdminPortfolioTabProps> = ({
  cnpjPortfolio,
  sellers,
  onSavePortfolio,
}) => {
  const [cnpjInput, setCnpjInput] = useState('');
  const [storeInput, setStoreInput] = useState('');
  const [sellerCodeInput, setSellerCodeInput] = useState(
    sellers[0]?.code || ''
  );
  const [singleError, setSingleError] = useState('');
  const [batchText, setBatchText] = useState('');
  const [batchResult, setBatchResult] = useState<{
    imported: number;
    updated: number;
    errors: string[];
  } | null>(null);
  const [search, setSearch] = useState('');
  const [sellerFilter, setSellerFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  const sellersByCode = useMemo(() => {
    const map: Record<string, Seller> = {};
    sellers.forEach((s) => {
      map[normalizeSellerCode(s.code)] = s;
    });
    return map;
  }, [sellers]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 2500);
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSingleError('');

    const cnpjDigits = normalizeCnpjDigits(cnpjInput);
    const cleanStore = storeInput.trim();
    const cleanSellerCode = normalizeSellerCode(
      sellerCodeInput || sellers[0]?.code || ''
    );

    if (!isValidCnpj(cnpjDigits)) {
      setSingleError('Informe um CNPJ válido com 14 dígitos.');
      return;
    }

    if (cleanStore.length < 2) {
      setSingleError('Informe o Nome da Loja ou Razão Social.');
      return;
    }

    if (!cleanSellerCode || !sellersByCode[cleanSellerCode]) {
      setSingleError(
        'Selecione um Vendedor Responsável cadastrado na aba "Vendedores".'
      );
      return;
    }

    const existingIndex = cnpjPortfolio.findIndex(
      (entry) => normalizeCnpjDigits(entry.cnpj) === cnpjDigits
    );

    const newEntry: CnpjPortfolioEntry = {
      id: `cnpj-${cnpjDigits}`,
      cnpj: cnpjDigits,
      storeName: cleanStore,
      sellerCode: cleanSellerCode,
      createdAt: new Date().toISOString(),
      autoAssigned: false,
    };

    if (existingIndex >= 0) {
      const updated = cnpjPortfolio.map((entry, idx) =>
        idx === existingIndex ? newEntry : entry
      );
      onSavePortfolio(updated);
      showToast('Vínculo de CNPJ atualizado');
    } else {
      onSavePortfolio([newEntry, ...cnpjPortfolio]);
      showToast('CNPJ vinculado à carteira');
    }

    setCnpjInput('');
    setStoreInput('');
  };

  const handleBatchImport = (e: React.FormEvent) => {
    e.preventDefault();
    setBatchResult(null);

    const lines = batchText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const nextMap = new Map<string, CnpjPortfolioEntry>();
    cnpjPortfolio.forEach((entry) => {
      nextMap.set(normalizeCnpjDigits(entry.cnpj), entry);
    });

    let imported = 0;
    let updated = 0;
    const errors: string[] = [];

    lines.forEach((line, index) => {
      const parts = line.split(';').map((p) => p.trim());
      if (parts.length < 3) {
        errors.push(
          `Linha ${index + 1}: formato inválido (use CNPJ ; Nome da Loja ; CodigoDoVendedor).`
        );
        return;
      }

      const [rawCnpj, rawStore, rawSellerCode] = parts;
      const cnpjDigits = normalizeCnpjDigits(rawCnpj);
      const cleanCode = normalizeSellerCode(rawSellerCode);
      const cleanStore = rawStore || 'Lojista Cadastrado';

      if (!isValidCnpj(cnpjDigits)) {
        errors.push(`Linha ${index + 1}: CNPJ inválido ("${rawCnpj}").`);
        return;
      }

      if (!cleanCode || !sellersByCode[cleanCode]) {
        errors.push(
          `Linha ${index + 1}: código de vendedor "${rawSellerCode}" não encontrado.`
        );
        return;
      }

      if (nextMap.has(cnpjDigits)) {
        updated += 1;
      } else {
        imported += 1;
      }

      nextMap.set(cnpjDigits, {
        id: `cnpj-${cnpjDigits}`,
        cnpj: cnpjDigits,
        storeName: cleanStore,
        sellerCode: cleanCode,
        createdAt: new Date().toISOString(),
        autoAssigned: false,
      });
    });

    const nextList = Array.from(nextMap.values());
    onSavePortfolio(nextList);
    setBatchResult({ imported, updated, errors });
    if (imported > 0 || updated > 0) {
      showToast(`${imported + updated} CNPJ(s) processado(s)`);
      if (errors.length === 0) {
        setBatchText('');
      }
    }
  };

  const handleReassignSeller = (entryId: string, nextSellerCode: string) => {
    const cleanCode = normalizeSellerCode(nextSellerCode);
    if (!cleanCode) return;
    const updated = cnpjPortfolio.map((entry) =>
      entry.id === entryId
        ? { ...entry, sellerCode: cleanCode, autoAssigned: false }
        : entry
    );
    onSavePortfolio(updated);
    showToast('Vendedor responsável alterado');
  };

  const handleDelete = (entryId: string) => {
    if (confirmDeleteId !== entryId) {
      setConfirmDeleteId(entryId);
      return;
    }
    onSavePortfolio(cnpjPortfolio.filter((e) => e.id !== entryId));
    setConfirmDeleteId(null);
    showToast('CNPJ removido da carteira');
  };

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = search.replace(/\D/g, '');
    return cnpjPortfolio.filter((entry) => {
      if (sellerFilter !== 'all' && entry.sellerCode !== sellerFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.storeName.toLowerCase().includes(q) ||
        (qDigits && entry.cnpj.includes(qDigits)) ||
        entry.sellerCode.toLowerCase().includes(q)
      );
    });
  }, [cnpjPortfolio, search, sellerFilter]);

  return (
    <div className="space-y-5">
      {sellers.length === 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            Cadastre primeiro pelo menos um vendedor na aba{' '}
            <strong>Vendedores</strong> para poder vincular CNPJs à carteira.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Single CNPJ Assignment */}
        <form
          onSubmit={handleSingleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[#162A63] uppercase flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0099D6]" />
                <span>Vincular CNPJ a um Vendedor</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Protege o atendimento: qualquer cotação com este CNPJ será direcionada obrigatoriamente ao vendedor titular.
              </p>
            </div>
            {feedback && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md shrink-0">
                <Check className="w-3.5 h-3.5" />
                {feedback}
              </span>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="pf-cnpj"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                CNPJ do Lojista *
              </label>
              <input
                id="pf-cnpj"
                type="text"
                inputMode="numeric"
                value={cnpjInput}
                onChange={(e) => setCnpjInput(formatCnpjMask(e.target.value))}
                placeholder="00.000.000/0000-00"
                maxLength={18}
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
              />
            </div>

            <div>
              <label
                htmlFor="pf-store"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Nome da Loja / Razão Social *
              </label>
              <input
                id="pf-store"
                type="text"
                value={storeInput}
                onChange={(e) => setStoreInput(e.target.value)}
                placeholder="Ex: Bazar Mar Azul Ltda"
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
              />
            </div>

            <div>
              <label
                htmlFor="pf-seller"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Vendedor Responsável *
              </label>
              <select
                id="pf-seller"
                value={sellerCodeInput}
                onChange={(e) => setSellerCodeInput(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
              >
                <option value="">Selecione o vendedor...</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.code}>
                    {s.name} (?v={s.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {singleError && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {singleError}
            </p>
          )}

          <button
            type="submit"
            disabled={sellers.length === 0}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Vincular CNPJ à Carteira</span>
          </button>
        </form>

        {/* Batch Quick Import */}
        <form
          onSubmit={handleBatchImport}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#162A63] uppercase flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#0099D6]" />
                <span>Importação Rápida em Lote</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Cole uma linha por cliente no formato{' '}
                <code className="font-mono-tabular bg-slate-100 px-1.5 py-0.5 rounded text-[#0B193C]">
                  CNPJ ; Nome da Loja ; CodigoDoVendedor
                </code>
              </p>
            </div>

            <textarea
              rows={6}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              placeholder={`12.345.678/0001-99 ; Bazar Mar Azul ; carlos\n98.765.432/0001-10 ; Mercado Central ; maria`}
              className="w-full px-3 py-2.5 text-xs font-mono-tabular leading-relaxed rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            />

            {batchResult && (
              <div
                className={`p-3 rounded-lg text-xs border space-y-1 ${
                  batchResult.errors.length > 0
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                <p className="font-bold">
                  Importados: {batchResult.imported} · Atualizados:{' '}
                  {batchResult.updated}
                </p>
                {batchResult.errors.map((err, idx) => (
                  <p key={idx} className="text-rose-700">
                    • {err}
                  </p>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={sellers.length === 0 || !batchText.trim()}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#162A63] hover:bg-[#0B193C] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#FACC15]" />
            <span>Processar Importação em Lote</span>
          </button>
        </form>
      </div>

      {/* Portfolio List & Filter */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 bg-[#F1F5F9] border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#162A63]">
            CNPJs Protegidos na Carteira ({cnpjPortfolio.length})
          </h3>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar CNPJ ou loja..."
                className="min-h-[38px] pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
              />
            </div>

            <select
              value={sellerFilter}
              onChange={(e) => setSellerFilter(e.target.value)}
              aria-label="Filtrar por vendedor"
              className="min-h-[38px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            >
              <option value="all">Todos os vendedores</option>
              {sellers.map((s) => (
                <option key={s.id} value={s.code}>
                  {s.name} (?v={s.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 mx-auto text-slate-400" />
            <p className="font-display text-sm font-bold text-[#162A63]">
              Nenhum CNPJ encontrado na carteira
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              CNPJs vinculados manualmente, importados em lote ou capturados
              automaticamente pelo link de um vendedor aparecem aqui.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredEntries.map((entry) => {
              const seller = sellersByCode[entry.sellerCode];
              const isConfirming = confirmDeleteId === entry.id;

              return (
                <div
                  key={entry.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/50"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular text-xs font-bold px-2 py-0.5 rounded bg-[#0B193C] text-white">
                        {formatCnpjMask(entry.cnpj)}
                      </span>
                      <span className="font-display text-sm font-bold text-[#162A63] uppercase truncate">
                        {entry.storeName}
                      </span>
                      {entry.autoAssigned && (
                        <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#0099D6] text-[10px] font-bold uppercase">
                          Auto-vinculado
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      Titular:{' '}
                      <strong className="text-[#0B193C]">
                        {seller
                          ? `${seller.name} (?v=${seller.code})`
                          : `Código ${entry.sellerCode} (vendedor não encontrado)`}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={entry.sellerCode}
                      onChange={(e) =>
                        handleReassignSeller(entry.id, e.target.value)
                      }
                      aria-label={`Alterar vendedor de ${entry.storeName}`}
                      className="min-h-[38px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                    >
                      {!seller && (
                        <option value={entry.sellerCode}>
                          {entry.sellerCode}
                        </option>
                      )}
                      {sellers.map((s) => (
                        <option key={s.id} value={s.code}>
                          {s.name} (?v={s.code})
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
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

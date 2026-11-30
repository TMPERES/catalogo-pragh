import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartItem,
  CnpjPortfolioEntry,
  CoastalCity,
  Seller,
} from '../types';
import { COASTAL_CITIES } from '../data/catalog';
import {
  buildWhatsAppUrl,
  formatCnpjMask,
  formatWhatsAppDisplay,
  getProductPackaging,
  isValidCnpj,
} from '../utils/format';
import {
  downloadQuotePngBlob,
  generateQuoteImageBlob,
} from '../utils/quoteImageGenerator';
import { resolveSellerRouting } from '../utils/sellerRouting';
import { ProductMedia } from './ProductMedia';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  storeName: string;
  onStoreNameChange: (val: string) => void;
  cnpj: string;
  onCnpjChange: (val: string) => void;
  city: CoastalCity | '';
  onCityChange: (val: CoastalCity | '') => void;
  defaultWhatsappNumber: string;
  sellers: Seller[];
  cnpjPortfolio: CnpjPortfolioEntry[];
  sessionSeller: Seller | null;
  onAssignCnpjToSeller: (params: {
    cnpj: string;
    storeName: string;
    sellerCode: string;
  }) => void;
}

function openExternalAnchor(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function formatQuoteMessageWithUnits(params: {
  storeName: string;
  cnpj: string;
  city: CoastalCity | '';
  items: CartItem[];
}): string {
  const totalUnits = params.items.reduce(
    (sum, item) => sum + Math.max(1, item.boxes || 1),
    0
  );

  const lines: string[] = [
    '*SOLICITAÇÃO DE COTAÇÃO ATACADO — PRAGH LOPES DISTRIBUIDORA*',
    '',
    `*Loja / Razão Social:* ${params.storeName.trim()}`,
    `*CNPJ:* ${formatCnpjMask(params.cnpj)}`,
    `*Cidade:* ${params.city || 'Litoral Paulista'}`,
    '',
    `*ITENS PARA COTAÇÃO (${params.items.length} ${
      params.items.length === 1 ? 'produto' : 'produtos'
    } · ${totalUnits} unidades no total):*`,
  ];

  params.items.forEach(({ product, boxes }, idx) => {
    const qty = Math.max(1, boxes || 1);
    lines.push(
      `${idx + 1}. *[SKU ${product.sku}]* ${product.name} — *Qtd: ${qty} ${
        qty === 1 ? 'unidade' : 'unidades'
      }* (${getProductPackaging(product)})`
    );
  });

  lines.push(
    '',
    'Aguardo retorno com os valores de atacado e condições para fechamento.'
  );

  return lines.join('\n');
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  storeName,
  onStoreNameChange,
  cnpj,
  onCnpjChange,
  city,
  onCityChange,
  defaultWhatsappNumber,
  sellers,
  cnpjPortfolio,
  sessionSeller,
  onAssignCnpjToSeller,
}) => {
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isGeneratingSend, setIsGeneratingSend] = useState(false);
  const [isGeneratingDownload, setIsGeneratingDownload] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'whatsapp-fallback' | 'error';
    text: string;
  } | null>(null);

  const isStoreValid = storeName.trim().length >= 3;
  const isCnpjValid = isValidCnpj(cnpj);
  const isCityValid = city !== '';
  const isFormValid = isStoreValid && isCnpjValid && isCityValid;
  const canSendWhatsApp = items.length > 0 && isFormValid;

  const totalUnits = useMemo(
    () => items.reduce((acc, item) => acc + Math.max(1, item.boxes || 1), 0),
    [items]
  );

  const routing = useMemo(
    () =>
      resolveSellerRouting({
        cnpj,
        sellers,
        cnpjPortfolio,
        sessionSeller,
        defaultWhatsappNumber,
      }),
    [cnpj, sellers, cnpjPortfolio, sessionSeller, defaultWhatsappNumber]
  );

  const quoteMessage = useMemo(
    () =>
      formatQuoteMessageWithUnits({
        storeName,
        cnpj,
        city,
        items,
      }),
    [storeName, cnpj, city, items]
  );

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl(quoteMessage, routing.whatsappNumber),
    [quoteMessage, routing.whatsappNumber]
  );

  if (!isOpen) return null;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(quoteMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadQuotePrint = async () => {
    if (items.length === 0 || isGeneratingDownload || isGeneratingSend) return;
    setStatusNotice(null);
    setIsGeneratingDownload(true);
    try {
      const blob = await generateQuoteImageBlob({
        items,
        storeName,
        cnpj,
        city,
        whatsappNumber: routing.whatsappNumber,
      });
      downloadQuotePngBlob(blob, 'cotacao-pragh-lopes.png');
      setStatusNotice({
        type: 'success',
        text: 'Print da cotação salvo! Arquivo "cotacao-pragh-lopes.png" baixado no seu dispositivo.',
      });
    } catch {
      setStatusNotice({
        type: 'error',
        text: 'Não foi possível gerar a imagem da cotação agora. Tente novamente.',
      });
    } finally {
      setIsGeneratingDownload(false);
    }
  };

  const handleSendWhatsAppWithImage = async () => {
    if (items.length === 0) return;
    if (!isFormValid) {
      setAttemptedSubmit(true);
      return;
    }
    if (isGeneratingSend || isGeneratingDownload) return;

    setStatusNotice(null);
    setIsGeneratingSend(true);

    try {
      if (!routing.isPortfolioProtected && sessionSeller) {
        onAssignCnpjToSeller({
          cnpj,
          storeName,
          sellerCode: sessionSeller.code,
        });
      }

      const blob = await generateQuoteImageBlob({
        items,
        storeName,
        cnpj,
        city,
        whatsappNumber: routing.whatsappNumber,
      });

      const file = new File([blob], 'cotacao-pragh-lopes.png', {
        type: 'image/png',
      });

      const isMobileDevice =
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.maxTouchPoints > 1 && window.innerWidth < 1024);

      const canNativeShareFiles =
        isMobileDevice &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] });

      if (canNativeShareFiles) {
        try {
          await navigator.share({
            title: 'Cotação Atacado — PRAGH LOPES Distribuidora',
            text: quoteMessage,
            files: [file],
          });
          setStatusNotice({
            type: 'success',
            text: 'Imagem e resumo da cotação enviados para compartilhamento no WhatsApp!',
          });
          return;
        } catch (shareErr) {
          if (
            shareErr instanceof Error &&
            shareErr.name === 'AbortError'
          ) {
            return;
          }
        }
      }

      downloadQuotePngBlob(blob, 'cotacao-pragh-lopes.png');
      setStatusNotice({
        type: 'whatsapp-fallback',
        text: 'Imagem da cotação baixada! Anexe na conversa do WhatsApp',
      });
      openExternalAnchor(whatsappUrl);
    } catch {
      setStatusNotice({
        type: 'error',
        text: 'Ocorreu um erro ao gerar o print. Você ainda pode copiar a lista ou abrir o WhatsApp.',
      });
    } finally {
      setIsGeneratingSend(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Lista de Cotação Atacado"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative z-10 w-full sm:w-[460px] max-w-full h-full bg-white shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#162A63] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShoppingBag className="w-5 h-5 text-[#FACC15] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold leading-tight truncate">
                Lista de Cotação Atacado
              </h2>
              <p className="text-[11px] text-[#7DD3FC] truncate">
                PRAGH LOPES Distribuidora · WhatsApp{' '}
                {formatWhatsAppDisplay(routing.whatsappNumber)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar lista de cotação"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Exclusivity Notice Strip */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#F1F5F9] border-b border-slate-200 shrink-0 flex items-center gap-2 text-xs text-[#162A63] font-semibold">
          <ShieldCheck className="w-4 h-4 text-[#0099D6] shrink-0" />
          <span>
            Venda exclusiva no atacado · Informe Loja e CNPJ para receber valores
          </span>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-5">
          {items.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#F1F5F9] flex items-center justify-center text-[#162A63]">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="font-display text-base font-bold text-[#162A63]">
                Sua lista de cotação está vazia
              </p>
              <p className="text-sm text-slate-500 max-w-xs mx-auto">
                Selecione os produtos no catálogo e digite a quantidade de
                unidades desejada para solicitar cotação no WhatsApp.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#162A63] hover:bg-[#0B193C] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Explorar Catálogo
              </button>
            </div>
          ) : (
            <>
              {/* Itemized List with Editable Units */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Itens Selecionados ({items.length})
                  </h3>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-xs font-medium text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                  >
                    Limpar lista
                  </button>
                </div>

                <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                  {items.map(({ product, boxes }) => {
                    const currentQty = Math.max(1, boxes || 1);
                    return (
                      <li key={product.id} className="p-3 space-y-2.5">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded border border-slate-200 bg-white p-1 shrink-0">
                            <ProductMedia
                              product={product}
                              className="w-full h-full object-contain"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <span className="block font-mono-tabular text-[10px] text-slate-500">
                              SKU {product.sku} · {getProductPackaging(product)}
                            </span>
                            <p className="text-xs font-bold text-[#162A63] uppercase leading-snug line-clamp-2">
                              {product.name}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(product.id)}
                            aria-label={`Remover ${product.name}`}
                            className="p-2 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Editable Units Bar inside Cart */}
                        <div className="flex items-center justify-between bg-[#F1F5F9] border border-slate-200 rounded-md px-3 py-1.5">
                          <label
                            htmlFor={`cart-qty-${product.id}`}
                            className="text-[11px] font-bold text-[#162A63]"
                          >
                            Quantidade (Unidades):
                          </label>
                          <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuantity(
                                  product.id,
                                  Math.max(1, currentQty - 1)
                                )
                              }
                              aria-label="Diminuir quantidade"
                              className="w-7 h-7 inline-flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              id={`cart-qty-${product.id}`}
                              type="number"
                              min={1}
                              value={currentQty}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                onUpdateQuantity(
                                  product.id,
                                  Number.isNaN(val) || val < 1 ? 1 : val
                                );
                              }}
                              className="w-14 h-7 text-center font-mono-tabular text-xs font-bold text-[#0B193C] border-x border-slate-200 focus:outline-none focus:bg-sky-50"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuantity(product.id, currentQty + 1)
                              }
                              aria-label="Aumentar quantidade"
                              className="w-7 h-7 inline-flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Quote Summary Box */}
              <div className="p-3.5 rounded-lg bg-[#F1F5F9] border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Produtos diferentes</span>
                  <span className="font-mono-tabular font-bold text-[#162A63]">
                    {items.length} {items.length === 1 ? 'item' : 'itens'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Total de unidades solicitadas</span>
                  <span className="font-mono-tabular font-bold text-[#0099D6]">
                    {totalUnits} {totalUnits === 1 ? 'unidade' : 'unidades'}
                  </span>
                </div>
                <p className="pt-1.5 border-t border-slate-200/80 text-[11px] text-slate-600">
                  Valores e fechamento por embalagem confirmados no atendimento via CNPJ.
                </p>
              </div>

              {/* Mandatory Identification Form */}
              <div className="space-y-3 pt-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#162A63]">
                  Identificação Obrigatória (Lojista / CNPJ)
                </h3>

                <div>
                  <label
                    htmlFor="store-name"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Nome da Loja / Razão Social *
                  </label>
                  <input
                    id="store-name"
                    type="text"
                    value={storeName}
                    onChange={(e) => onStoreNameChange(e.target.value)}
                    placeholder="Ex: Bazar Mar Azul / Mercado Central"
                    className={`w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0099D6] ${
                      attemptedSubmit && !isStoreValid
                        ? 'border-rose-500'
                        : 'border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="store-cnpj"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    CNPJ *
                  </label>
                  <input
                    id="store-cnpj"
                    type="text"
                    inputMode="numeric"
                    value={cnpj}
                    onChange={(e) => onCnpjChange(formatCnpjMask(e.target.value))}
                    placeholder="00.000.000/0000-00"
                    maxLength={18}
                    className={`w-full min-h-[44px] px-3 py-2 text-sm font-mono-tabular rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0099D6] ${
                      attemptedSubmit && !isCnpjValid
                        ? 'border-rose-500'
                        : 'border-slate-300'
                    }`}
                  />
                </div>

                {routing.noticeVariant && routing.noticeTitle && routing.noticeMessage && (
                  <div
                    role="status"
                    className={
                      routing.noticeVariant === 'conflict-other-seller'
                        ? 'p-3.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-2.5'
                        : 'p-3.5 rounded-lg bg-sky-50 border border-[#0099D6]/60 text-[#0B193C] text-xs flex items-start gap-2.5'
                    }
                  >
                    {routing.noticeVariant === 'conflict-other-seller' ? (
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#0099D6]" />
                    )}
                    <div className="space-y-0.5">
                      <p className="font-bold leading-snug">
                        {routing.noticeTitle}
                      </p>
                      <p className="leading-relaxed opacity-90">
                        {routing.noticeMessage}
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="coastal-city"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Cidade do Litoral Paulista *
                  </label>
                  <select
                    id="coastal-city"
                    value={city}
                    onChange={(e) => onCityChange(e.target.value as CoastalCity | '')}
                    className={`w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0099D6] ${
                      attemptedSubmit && !isCityValid
                        ? 'border-rose-500'
                        : 'border-slate-300'
                    }`}
                  >
                    <option value="">Selecione a cidade de entrega...</option>
                    {COASTAL_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Sticky Drawer Footer */}
        {items.length > 0 && (
          <div className="p-4 sm:p-5 bg-white border-t border-slate-200 space-y-2.5 shrink-0">
            {attemptedSubmit && !canSendWhatsApp && (
              <div
                role="alert"
                className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  Para enviar a cotação, informe o Nome da Loja, o CNPJ (14
                  dígitos){!isCityValid ? ' e selecione a cidade' : ''}.
                </span>
              </div>
            )}

            {statusNotice && (
              <div
                role="status"
                className={`p-3 rounded-lg text-xs flex items-start justify-between gap-2.5 border ${
                  statusNotice.type === 'error'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  {statusNotice.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  ) : (
                    <ImageIcon className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                  )}
                  <div className="space-y-1 min-w-0">
                    <p className="font-bold leading-snug">{statusNotice.text}</p>
                    {statusNotice.type === 'whatsapp-fallback' && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-[#162A63] underline hover:text-[#0099D6]"
                      >
                        <span>Abrir conversa no WhatsApp</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStatusNotice(null)}
                  aria-label="Fechar aviso"
                  className="text-slate-500 hover:text-slate-700 p-0.5 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleSendWhatsAppWithImage}
              disabled={isGeneratingSend || isGeneratingDownload}
              className={`w-full min-h-[48px] px-4 py-3 rounded-lg text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-70 ${
                canSendWhatsApp
                  ? 'bg-[#10B981] hover:bg-[#059669] active:bg-[#047857]'
                  : 'bg-[#10B981]/85 hover:bg-[#10B981]'
              }`}
            >
              {isGeneratingSend ? (
                <>
                  <Loader2 className="w-5 h-5 shrink-0 animate-spin" />
                  <span>Gerando Imagem da Cotação...</span>
                </>
              ) : (
                <>
                  <MessageCircle className="w-5 h-5 shrink-0" />
                  <span>
                    {routing.conflictWithSessionSeller && routing.targetSeller
                      ? `Enviar Cotação ao Titular (${routing.targetSeller.name})`
                      : 'Solicitar Valores no WhatsApp'}
                  </span>
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadQuotePrint}
                disabled={isGeneratingDownload || isGeneratingSend}
                className="flex-1 min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[#162A63] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isGeneratingDownload ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Gerando Print...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 text-[#0099D6] shrink-0" />
                    <span>Baixar Print da Cotação</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopySummary}
                title="Copiar resumo em texto"
                className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
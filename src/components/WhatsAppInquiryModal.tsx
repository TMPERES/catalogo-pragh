import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { COASTAL_CITIES } from '../data/catalog';
import { CnpjPortfolioEntry, CoastalCity, Seller } from '../types';
import {
  buildWhatsAppQuoteMessage,
  buildWhatsAppUrl,
  formatCnpjMask,
  formatWhatsAppDisplay,
  isValidCnpj,
} from '../utils/format';
import { resolveSellerRouting } from '../utils/sellerRouting';

interface WhatsAppInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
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
  subject?: string;
}

export const WhatsAppInquiryModal: React.FC<WhatsAppInquiryModalProps> = ({
  isOpen,
  onClose,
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
  subject,
}) => {
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const isStoreValid = storeName.trim().length >= 3;
  const isCnpjValid = isValidCnpj(cnpj);
  const isCityValid = city !== '';
  const canSend = isStoreValid && isCnpjValid && isCityValid;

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

  const message = useMemo(
    () =>
      buildWhatsAppQuoteMessage({
        storeName,
        cnpj,
        city,
        items: [],
        inquirySubject: subject,
      }),
    [storeName, cnpj, city, subject]
  );

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl(message, routing.whatsappNumber),
    [message, routing.whatsappNumber]
  );

  if (!isOpen) return null;

  const handleDispatchClick = () => {
    if (!routing.isPortfolioProtected && sessionSeller && isCnpjValid) {
      onAssignCnpjToSeller({
        cnpj,
        storeName,
        sellerCode: sessionSeller.code,
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Atendimento e Consulta de Preços no Atacado"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#162A63] text-white flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold leading-tight">
              Atendimento e Tabela de Atacado
            </h2>
            <p className="text-[11px] text-[#7DD3FC] mt-0.5">
              PRAGH LOPES Distribuidora ·{' '}
              {formatWhatsAppDisplay(routing.whatsappNumber)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar atendimento"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3 rounded-lg bg-[#F1F5F9] border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#162A63] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#162A63]">
                Venda exclusiva no atacado para Lojistas e CNPJ
              </p>
              <p className="mt-0.5 text-slate-600">
                Informe os dados comerciais abaixo para liberar a tabela de
                valores e atendimento via WhatsApp.
              </p>
            </div>
          </div>

          {subject && (
            <div className="px-3 py-2 rounded-lg bg-sky-50 border border-sky-200 text-xs text-[#0B193C] font-medium">
              {subject}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label
                htmlFor="inq-store-name"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Nome da Loja / Razão Social *
              </label>
              <input
                id="inq-store-name"
                type="text"
                value={storeName}
                onChange={(e) => onStoreNameChange(e.target.value)}
                placeholder="Ex: Bazar Mar Azul Ltda"
                className={`w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0099D6] ${
                  attemptedSubmit && !isStoreValid
                    ? 'border-rose-500'
                    : 'border-slate-300'
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="inq-cnpj"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                CNPJ *
              </label>
              <input
                id="inq-cnpj"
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
                htmlFor="inq-city"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Cidade do Litoral Paulista *
              </label>
              <select
                id="inq-city"
                value={city}
                onChange={(e) => onCityChange(e.target.value as CoastalCity | '')}
                className={`w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0099D6] ${
                  attemptedSubmit && !isCityValid
                    ? 'border-rose-500'
                    : 'border-slate-300'
                }`}
              >
                <option value="">Selecione a cidade...</option>
                {COASTAL_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {attemptedSubmit && !canSend && (
            <div
              role="alert"
              className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>
                Para receber a tabela de atacado, informe o Nome da Loja e o CNPJ
                (14 dígitos) e selecione a cidade.
              </span>
            </div>
          )}

          {canSend ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleDispatchClick}
              className="w-full min-h-[48px] px-4 py-3 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <MessageCircle className="w-5 h-5 shrink-0" />
              <span>
                {routing.conflictWithSessionSeller && routing.targetSeller
                  ? `Enviar Cotação ao Titular (${routing.targetSeller.name})`
                  : 'Solicitar Valores no WhatsApp'}
              </span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setAttemptedSubmit(true)}
              className="w-full min-h-[48px] px-4 py-3 rounded-lg bg-[#10B981]/85 hover:bg-[#10B981] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-5 h-5 shrink-0" />
              <span>
                {routing.conflictWithSessionSeller && routing.targetSeller
                  ? `Enviar Cotação ao Titular (${routing.targetSeller.name})`
                  : 'Solicitar Valores no WhatsApp'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

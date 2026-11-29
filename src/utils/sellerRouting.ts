import { CnpjPortfolioEntry, Seller } from '../types';
import {
  isValidCnpj,
  normalizeCnpjDigits,
  normalizeSellerCode,
} from './format';

export type PortfolioNoticeVariant =
  | 'conflict-other-seller'
  | 'titular-from-general';

export interface SellerRoutingResolution {
  whatsappNumber: string;
  targetSeller: Seller | null;
  isPortfolioProtected: boolean;
  conflictWithSessionSeller: boolean;
  noticeVariant: PortfolioNoticeVariant | null;
  noticeTitle: string | null;
  noticeMessage: string | null;
}

export function resolveSellerRouting(params: {
  cnpj: string;
  sellers: Seller[];
  cnpjPortfolio: CnpjPortfolioEntry[];
  sessionSeller: Seller | null;
  defaultWhatsappNumber: string;
}): SellerRoutingResolution {
  const {
    cnpj,
    sellers,
    cnpjPortfolio,
    sessionSeller,
    defaultWhatsappNumber,
  } = params;

  const cnpjDigits = normalizeCnpjDigits(cnpj);

  if (isValidCnpj(cnpjDigits)) {
    const portfolioEntry = cnpjPortfolio.find(
      (entry) => normalizeCnpjDigits(entry.cnpj) === cnpjDigits
    );

    if (portfolioEntry) {
      const ownerCode = normalizeSellerCode(portfolioEntry.sellerCode);
      const ownerSeller = sellers.find(
        (s) => normalizeSellerCode(s.code) === ownerCode && s.active !== false
      );

      if (ownerSeller) {
        if (!sessionSeller) {
          return {
            whatsappNumber: ownerSeller.whatsappNumber,
            targetSeller: ownerSeller,
            isPortfolioProtected: true,
            conflictWithSessionSeller: false,
            noticeVariant: 'titular-from-general',
            noticeTitle: 'Representante titular identificado',
            noticeMessage: `Sua loja já conta com atendimento dedicado de ${ownerSeller.name}. Direcionando sua cotação diretamente para o WhatsApp dele.`,
          };
        }

        const isDifferentSeller =
          normalizeSellerCode(sessionSeller.code) !== ownerSeller.code;

        if (isDifferentSeller) {
          return {
            whatsappNumber: ownerSeller.whatsappNumber,
            targetSeller: ownerSeller,
            isPortfolioProtected: true,
            conflictWithSessionSeller: true,
            noticeVariant: 'conflict-other-seller',
            noticeTitle: 'Cliente vinculado a outro representante',
            noticeMessage: `Este CNPJ já pertence à carteira ativa de ${ownerSeller.name}. O envio desta cotação está bloqueado para outros representantes e será direcionado exclusivamente ao titular.`,
          };
        }

        return {
          whatsappNumber: ownerSeller.whatsappNumber,
          targetSeller: ownerSeller,
          isPortfolioProtected: true,
          conflictWithSessionSeller: false,
          noticeVariant: null,
          noticeTitle: null,
          noticeMessage: null,
        };
      }
    }
  }

  if (sessionSeller && sessionSeller.active !== false) {
    return {
      whatsappNumber: sessionSeller.whatsappNumber,
      targetSeller: sessionSeller,
      isPortfolioProtected: false,
      conflictWithSessionSeller: false,
      noticeVariant: null,
      noticeTitle: null,
      noticeMessage: null,
    };
  }

  return {
    whatsappNumber: defaultWhatsappNumber,
    targetSeller: null,
    isPortfolioProtected: false,
    conflictWithSessionSeller: false,
    noticeVariant: null,
    noticeTitle: null,
    noticeMessage: null,
  };
}

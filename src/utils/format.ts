import { CartItem, CoastalCity, Product } from '../types';

export const DEFAULT_WHATSAPP_NUMBER = '5513996655753';

export function normalizeWhatsappNumber(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

export function normalizeSellerCode(rawCode: string): string {
  return rawCode
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
}

export function normalizeCnpjDigits(rawCnpj: string): string {
  return rawCnpj.replace(/\D/g, '').slice(0, 14);
}

export function formatWhatsAppDisplay(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  const local = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  }
  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  }
  return rawNumber;
}

export function formatCnpjMask(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8)
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12)
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

export function isValidCnpj(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 14) return false;
  // Reject trivial repeated sequences such as 00000000000000
  if (/^(\d)\1{13}$/.test(digits)) return false;
  return true;
}

export function getProductPackaging(product: Product): string {
  return product.packageType === 'Fardo' ? 'Fardo Fechado' : 'Caixa Fechada';
}

export function getProductBadge(product: Product): 'NOVIDADE' | 'ALTO GIRO' | 'PROMOÇÃO' | '' {
  if (product.badge) return product.badge;
  if (product.isPromo) return 'PROMOÇÃO';
  if (product.isNew) return 'NOVIDADE';
  return '';
}

export function buildWhatsAppQuoteMessage(params: {
  storeName: string;
  cnpj: string;
  city: CoastalCity | '';
  items: CartItem[];
  inquirySubject?: string;
}): string {
  const { storeName, cnpj, city, items, inquirySubject } = params;

  const lines: string[] = [
    '*SOLICITAÇÃO DE COTAÇÃO ATACADO — PRAGH LOPES DISTRIBUIDORA*',
    '',
    '*Identificação do Lojista:*',
    `• Loja / Razão Social: ${storeName.trim()}`,
    `• CNPJ: ${formatCnpjMask(cnpj)}`,
    `• Cidade (Litoral Paulista): ${city}`,
    '',
  ];

  if (items.length > 0) {
    lines.push('*Itens Selecionados (Embalagem Fechada):*');
    items.forEach((item) => {
      lines.push(
        `▪ [${item.product.sku}] ${item.product.name} (${getProductPackaging(
          item.product
        )})`
      );
    });
    lines.push(
      '',
      `*Total de itens:* ${items.length} ${
        items.length === 1 ? 'produto selecionado' : 'produtos selecionados'
      }`
    );
  } else {
    lines.push(
      '*Solicitação:*',
      inquirySubject ||
        'Solicito a quantidade por embalagem e os valores de atacado para atendimento com CNPJ.'
    );
  }

  lines.push(
    '',
    'Solicito a quantidade por embalagem, os valores de atacado e as condições comerciais pela PRAGH LOPES Distribuidora.'
  );

  return lines.join('\n');
}

export function buildWhatsAppUrl(
  message: string,
  whatsappNumber = DEFAULT_WHATSAPP_NUMBER
): string {
  const cleanNumber =
    normalizeWhatsappNumber(whatsappNumber) || DEFAULT_WHATSAPP_NUMBER;
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

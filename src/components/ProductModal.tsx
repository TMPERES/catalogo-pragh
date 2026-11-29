import React from 'react';
import {
  FileText,
  MessageCircle,
  Package,
  ShoppingCart,
  X,
} from 'lucide-react';
import { Product } from '../types';
import { getProductBadge, getProductPackaging } from '../utils/format';
import { ProductMedia } from './ProductMedia';

interface ProductModalProps {
  product: Product | null;
  departmentLabel: string;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onConsultProductPrice: (product: Product) => void;
  isSelectedInCart: boolean;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  departmentLabel,
  onClose,
  onAddToCart,
  onConsultProductPrice,
  isSelectedInCart,
}) => {
  if (!product) return null;

  const badge = getProductBadge(product);

  const handleConfirmAdd = () => {
    onAddToCart(product);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Detalhes do produto ${product.name}`}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 bg-[#162A63] text-white shrink-0">
          <div className="min-w-0 flex items-center gap-2 text-xs">
            <span className="font-mono-tabular font-bold text-[#FACC15]">
              SKU {product.sku}
            </span>
            <span className="text-white/40" aria-hidden="true">
              /
            </span>
            <span className="text-[#7DD3FC] font-medium truncate">
              {departmentLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Responsive Body: Stacked on Mobile (sm), 2 Columns Side-by-Side on Tablet/Desktop (md / lg) */}
        <div className="flex-1 overflow-y-auto md:overflow-hidden grid grid-cols-1 md:grid-cols-[minmax(280px,45%)_1fr]">
          {/* Left / Top: Clean Square Product Image */}
          <div className="p-4 sm:p-6 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex items-center justify-center">
            <div className="relative w-full max-w-[360px] md:max-w-none aspect-square bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-center overflow-hidden">
              <ProductMedia
                product={product}
                className="w-full h-full object-contain"
              />
              {badge && (
                <span
                  className={`absolute top-3 left-3 px-2.5 py-1 rounded text-[10px] font-bold tracking-wider uppercase ${
                    badge === 'PROMOÇÃO'
                      ? 'bg-[#FACC15] text-[#0B193C]'
                      : badge === 'ALTO GIRO'
                      ? 'bg-[#162A63] text-[#FACC15]'
                      : 'bg-[#0099D6] text-white'
                  }`}
                >
                  {badge}
                </span>
              )}
            </div>
          </div>

          {/* Right / Bottom: Complete Product Info & Scrollable Specs */}
          <div className="flex flex-col md:max-h-[calc(92vh-60px)] md:overflow-y-auto">
            <div className="p-4 sm:p-6 space-y-4 flex-1">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#162A63] uppercase leading-snug">
                  {product.name}
                </h2>
              </div>

              {/* Packaging & Consultation Notice Box */}
              <div className="p-3.5 rounded-lg bg-[#F1F5F9] border border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <Package className="w-4 h-4 text-[#0099D6] shrink-0" />
                    Embalagem de Venda
                  </span>
                  <span className="font-mono-tabular font-bold text-[#0B193C]">
                    {getProductPackaging(product)}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-200/80 text-xs">
                  <span className="font-semibold text-[#162A63]">
                    Consulte a quantidade e valores no atendimento (exclusivo para CNPJ)
                  </span>
                </div>
              </div>

              {/* Technical Specifications Block (Preserves Line Breaks & Dividers) */}
              <div className="space-y-2 pt-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#0099D6]" />
                  Informações e Ficha Técnica
                </h3>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 divide-y divide-slate-200">
                  <div className="p-3.5 text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">
                    {product.specs}
                  </div>
                  {product.dimensions && (
                    <div className="px-3.5 py-2.5 text-xs text-slate-600 flex items-center justify-between gap-3">
                      <span className="font-semibold text-slate-500 uppercase">
                        Medidas / Capacidade
                      </span>
                      <span className="font-mono-tabular font-bold text-slate-800 text-right">
                        {product.dimensions}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sticky Bottom Actions inside Info Column */}
            <div className="p-4 sm:px-6 sm:pb-6 sm:pt-3 bg-white border-t border-slate-200 space-y-2.5 shrink-0">
              <button
                type="button"
                onClick={handleConfirmAdd}
                className={`w-full min-h-[46px] px-4 py-2.5 rounded-lg text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isSelectedInCart
                    ? 'bg-[#059669] hover:bg-[#047857]'
                    : 'bg-[#10B981] hover:bg-[#059669]'
                }`}
              >
                {isSelectedInCart ? (
                  <span>Selecionado na Cotação ✓</span>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4 shrink-0" />
                    <span>Adicionar à Cotação</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConsultProductPrice(product);
                }}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-[#162A63] text-[#162A63] hover:bg-[#162A63] hover:text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Consultar Quantidade e Valores no WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

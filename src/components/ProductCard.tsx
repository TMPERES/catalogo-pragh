import React, { useState } from 'react';
import { Package, ShoppingCart } from 'lucide-react';
import { Product } from '../types';
import { getProductBadge, getProductPackaging } from '../utils/format';
import { ProductMedia } from './ProductMedia';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onOpenDetail: (product: Product) => void;
  isSelectedInCart: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onAddToCart,
  onOpenDetail,
  isSelectedInCart,
}) => {
  const [justClicked, setJustClicked] = useState<boolean>(false);
  const badge = getProductBadge(product);
  const showSelectedState = isSelectedInCart || justClicked;

  const handleAdd = () => {
    onAddToCart(product);
    setJustClicked(true);
  };

  const badgeStyles: Record<string, string> = {
    PROMOÇÃO: 'bg-[#FACC15] text-[#0B193C]',
    NOVIDADE: 'bg-[#0099D6] text-white',
    'ALTO GIRO': 'bg-[#162A63] text-[#FACC15]',
  };

  return (
    <article className="group bg-white border border-slate-300 rounded-lg flex flex-col justify-between overflow-hidden transition-all duration-150 hover:border-[#0099D6] hover:shadow-md">
      {/* Top Clickable Area: Image + Title */}
      <div>
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="w-full text-left block focus-visible:outline-2 focus-visible:outline-[#0099D6] cursor-pointer"
        >
          {/* Studio Product Photo on Pure White */}
          <div className="relative bg-white aspect-[4/3] p-3 border-b border-slate-200 overflow-hidden">
            <ProductMedia
              product={product}
              className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
            />

            {badge && (
              <span
                className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase ${
                  badgeStyles[badge] || 'bg-[#0099D6] text-white'
                }`}
              >
                {badge}
              </span>
            )}
          </div>

          {/* SKU + Title */}
          <div className="px-3.5 pt-3 pb-2">
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 font-mono-tabular mb-1">
              <span>SKU {product.sku}</span>
            </div>

            <h3 className="font-display text-[13px] sm:text-sm font-bold text-[#162A63] uppercase leading-snug line-clamp-2 min-h-[2.4rem] group-hover:text-[#0099D6] transition-colors">
              {product.name}
            </h3>
          </div>
        </button>

        {/* Closed Packaging Highlight + Consultation Notice */}
        <div className="px-3.5 pb-3 space-y-2">
          <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-xs font-bold text-[#0B193C]">
            <Package className="w-4 h-4 text-[#0099D6] shrink-0" />
            <span>{getProductPackaging(product)}</span>
          </div>

          <p className="text-[11px] font-medium text-slate-600 bg-[#F1F5F9] border border-slate-200 rounded-md px-2.5 py-1.5 leading-snug">
            Consulte a quantidade e valores no atendimento
          </p>
        </div>
      </div>

      {/* Exclusive Full-Width Green Action Button */}
      <div className="px-3 sm:px-3.5 pb-3.5 pt-1">
        <button
          type="button"
          onClick={handleAdd}
          className={`w-full min-h-[44px] px-3 py-2 rounded-md font-semibold text-xs sm:text-[13px] text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0B193C] ${
            showSelectedState
              ? 'bg-[#059669] ring-2 ring-[#10B981]/30'
              : 'bg-[#10B981] hover:bg-[#059669] active:bg-[#047857]'
          }`}
        >
          {showSelectedState ? (
            <span>Selecionado na Cotação ✓</span>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4 shrink-0" />
              <span>Adicionar à Cotação</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
};

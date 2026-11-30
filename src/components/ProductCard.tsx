import React, { useEffect, useState } from 'react';
import { Minus, Package, Plus, ShoppingCart } from 'lucide-react';
import { Product } from '../types';
import { getProductBadge, getProductPackaging } from '../utils/format';
import { ProductMedia } from './ProductMedia';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product, quantity: number) => void;
  onOpenDetail: (product: Product) => void;
  isSelectedInCart: boolean;
  cartQuantity?: number;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onAddToCart,
  onOpenDetail,
  isSelectedInCart,
  cartQuantity,
}) => {
  const [qtyInput, setQtyInput] = useState<string>(
    cartQuantity && cartQuantity > 0 ? String(cartQuantity) : '1'
  );
  const [justUpdated, setJustUpdated] = useState<boolean>(false);

  useEffect(() => {
    if (cartQuantity && cartQuantity > 0) {
      setQtyInput(String(cartQuantity));
    }
  }, [cartQuantity]);

  const badge = getProductBadge(product);

  const parsedQty = Math.max(1, parseInt(qtyInput, 10) || 1);

  const handleQtyChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '');
    setQtyInput(digitsOnly);
    const num = parseInt(digitsOnly, 10);
    if (isSelectedInCart && num >= 1) {
      onAddToCart(product, num);
    }
  };

  const handleQtyBlur = () => {
    const valid = Math.max(1, parseInt(qtyInput, 10) || 1);
    setQtyInput(String(valid));
    if (isSelectedInCart) {
      onAddToCart(product, valid);
    }
  };

  const stepQty = (delta: number) => {
    const next = Math.max(1, parsedQty + delta);
    setQtyInput(String(next));
    if (isSelectedInCart) {
      onAddToCart(product, next);
    }
  };

  const handleAdd = () => {
    const valid = Math.max(1, parseInt(qtyInput, 10) || 1);
    setQtyInput(String(valid));
    onAddToCart(product, valid);
    setJustUpdated(true);
    window.setTimeout(() => setJustUpdated(false), 1800);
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

        {/* Closed Packaging Highlight + Quantity Input */}
        <div className="px-3.5 pb-3 space-y-2.5">
          <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-xs font-bold text-[#0B193C]">
            <Package className="w-4 h-4 text-[#0099D6] shrink-0" />
            <span>{getProductPackaging(product)}</span>
          </div>

          {/* Quantity Selector (Typeable Units) */}
          <div className="bg-[#F1F5F9] border border-slate-200 rounded-md p-2 flex items-center justify-between gap-2">
            <label
              htmlFor={`qty-${product.id}`}
              className="text-[11px] font-bold text-[#162A63] leading-tight"
            >
              Qtd. Unidades:
            </label>

            <div className="flex items-center bg-white border border-slate-300 rounded-md overflow-hidden">
              <button
                type="button"
                onClick={() => stepQty(-1)}
                aria-label="Diminuir unidades"
                className="w-7 h-8 inline-flex items-center justify-center text-slate-600 hover:bg-slate-100 active:bg-slate-200 transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <input
                id={`qty-${product.id}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={qtyInput}
                onChange={(e) => handleQtyChange(e.target.value)}
                onBlur={handleQtyBlur}
                aria-label={`Quantidade de unidades de ${product.name}`}
                className="w-12 h-8 text-center font-mono-tabular text-xs font-bold text-[#0B193C] border-x border-slate-200 focus:outline-none focus:bg-sky-50"
              />
              <button
                type="button"
                onClick={() => stepQty(1)}
                aria-label="Aumentar unidades"
                className="w-7 h-8 inline-flex items-center justify-center text-slate-600 hover:bg-slate-100 active:bg-slate-200 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Exclusive Full-Width Green Action Button */}
      <div className="px-3 sm:px-3.5 pb-3.5 pt-1">
        <button
          type="button"
          onClick={handleAdd}
          className={`w-full min-h-[44px] px-3 py-2 rounded-md font-semibold text-xs sm:text-[13px] text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0B193C] ${
            isSelectedInCart
              ? 'bg-[#059669] ring-2 ring-[#10B981]/30'
              : 'bg-[#10B981] hover:bg-[#059669] active:bg-[#047857]'
          }`}
        >
          {isSelectedInCart ? (
            <span>
              {justUpdated
                ? `Atualizado (${parsedQty} un.) ✓`
                : `Na Cotação (${parsedQty} un.) ✓`}
            </span>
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
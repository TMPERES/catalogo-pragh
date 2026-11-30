import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { BannerTheme, HeroBanner } from '../types';

interface HeroBannerCarouselProps {
  banners: HeroBanner[];
  onSelectCategory: (categoryId: string) => void;
}

export const BANNER_THEME_STYLES: Record<
  BannerTheme,
  {
    container: string;
    badge: string;
    cta: string;
    accentLine: string;
  }
> = {
  verao: {
    container:
      'bg-gradient-to-r from-[#0B193C] via-[#162A63] to-[#0099D6]',
    badge: 'bg-[#FACC15] text-[#0B193C]',
    cta: 'bg-[#10B981] hover:bg-[#059669] text-white',
    accentLine: 'bg-[#38BDF8]',
  },
  'black-friday': {
    container:
      'bg-gradient-to-r from-[#090D16] via-[#18181B] to-[#27272A]',
    badge: 'bg-[#FACC15] text-[#090D16]',
    cta: 'bg-[#FACC15] hover:bg-[#EAB308] text-[#090D16]',
    accentLine: 'bg-[#FACC15]',
  },
  natal: {
    container:
      'bg-gradient-to-r from-[#7F1D1D] via-[#991B1B] to-[#B45309]',
    badge: 'bg-[#FACC15] text-[#450A0A]',
    cta: 'bg-[#10B981] hover:bg-[#059669] text-white',
    accentLine: 'bg-[#FDE047]',
  },
  institutional: {
    container:
      'bg-gradient-to-r from-[#0B193C] via-[#162A63] to-[#1E3A8A]',
    badge: 'bg-[#0099D6] text-white',
    cta: 'bg-[#10B981] hover:bg-[#059669] text-white',
    accentLine: 'bg-[#0099D6]',
  },
};

export const HeroBannerCarousel: React.FC<HeroBannerCarouselProps> = ({
  banners,
  onSelectCategory,
}) => {
  const activeBanners = banners.filter((b) => b.active);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (currentIndex >= activeBanners.length && activeBanners.length > 0) {
      setCurrentIndex(0);
    }
  }, [activeBanners.length, currentIndex]);

  useEffect(() => {
    if (activeBanners.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [activeBanners.length, isPaused]);

  if (activeBanners.length === 0) return null;

  const current = activeBanners[currentIndex] || activeBanners[0];
  const themeStyle = BANNER_THEME_STYLES[current.theme] || BANNER_THEME_STYLES.institutional;
  const hasCustomImage = Boolean(current.imageUrl && current.imageUrl.trim());

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
  };

  return (
    <section
      aria-label="Campanhas sazonais em destaque"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="px-3.5 sm:px-5 lg:px-6 pt-3.5 sm:pt-4"
    >
      <div
        className={`relative rounded-xl overflow-hidden border border-slate-200 shadow-sm min-h-[190px] sm:min-h-[230px] lg:min-h-[250px] flex items-center ${
          hasCustomImage ? 'bg-[#0B193C]' : themeStyle.container
        }`}
      >
        {/* Uploaded/URL Background Image 100% Sharp (No Dark Scrim) */}
        {hasCustomImage && (
          <img
            src={current.imageUrl}
            alt={current.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-top"
          />
        )}

        {/* Geometric Decorative Structural Pattern (when no photo) */}
        {!hasCustomImage && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 bottom-0 w-1/2 opacity-15 overflow-hidden"
          >
            <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full border-[24px] border-white/30" />
            <div className="absolute right-20 -bottom-16 w-48 h-48 rounded-full border-[16px] border-white/25" />
          </div>
        )}

        {/* Content */}
        <div className="relative z-10 w-full px-5 sm:px-8 lg:px-10 py-5 sm:py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            {current.badgeText.trim() && (
              <span
                className={`inline-block px-2.5 py-1 rounded text-[11px] font-extrabold tracking-wider uppercase shadow-sm ${themeStyle.badge}`}
              >
                {current.badgeText}
              </span>
            )}

            {/* Só renderiza título/subtítulo em texto se NÃO houver imagem personalizada (evita sobrepor arte pronta) */}
            {!hasCustomImage && (
              <>
                <h2 className="font-display text-xl sm:text-2xl lg:text-[28px] font-extrabold text-white tracking-tight leading-tight text-balance">
                  {current.title}
                </h2>

                {current.subtitle.trim() && (
                  <p className="text-xs sm:text-sm text-slate-100/90 max-w-xl leading-relaxed">
                    {current.subtitle}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0 ml-auto">
            <button
              type="button"
              onClick={() => onSelectCategory(current.targetCategoryId || 'all')}
              className={`min-h-[44px] px-5 py-2.5 rounded-lg font-bold text-xs sm:text-sm inline-flex items-center gap-2 shadow-md transition-colors whitespace-nowrap cursor-pointer ${themeStyle.cta}`}
            >
              <span>{current.ctaText || 'Ver Produtos'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Multi-Slide Controls */}
        {activeBanners.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Banner anterior"
              className="hidden sm:inline-flex absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Próximo banner"
              className="hidden sm:inline-flex absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
              {activeBanners.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Ir para campanha ${b.title}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === currentIndex
                      ? 'w-6 bg-[#FACC15]'
                      : 'w-2 bg-white/55 hover:bg-white/85'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
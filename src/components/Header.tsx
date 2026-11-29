import React, { useState } from 'react';
import { Menu, MessageCircle, Search, ShoppingBag, X } from 'lucide-react';
import { Department, DepartmentId } from '../types';

interface HeaderProps {
  activeDepartment: DepartmentId;
  onSelectDepartment: (id: DepartmentId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileDrawer: () => void;
  onOpenCart: () => void;
  onOpenInquiry: () => void;
  totalPackages: number;
  departments: Department[];
}

export const Header: React.FC<HeaderProps> = ({
  activeDepartment,
  onSelectDepartment,
  searchQuery,
  onSearchChange,
  onOpenMobileDrawer,
  onOpenCart,
  onOpenInquiry,
  totalPackages,
  departments,
}) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const quickNavItems: { id: DepartmentId; label: string }[] = [
    { id: 'novidades', label: 'NOVIDADES' },
    { id: 'promocoes', label: 'PROMOÇÕES' },
    { id: 'verao-praia', label: 'VERÃO & PRAIA' },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <>
      {/* Top Wholesale Exclusivity Notice Bar */}
      <div className="bg-[#0B193C] text-[#FACC15] border-b border-white/10 px-3 py-1.5 text-center">
        <p className="text-[10px] sm:text-xs font-bold tracking-wider uppercase">
          VENDA EXCLUSIVA NO ATACADO • ATENDIMENTO SOMENTE PARA LOJISTAS E CNPJ
        </p>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 w-full bg-[#162A63] text-white border-b border-[#0B193C] shadow-sm">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
          {/* Left: Mobile Drawer Trigger + Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={onOpenMobileDrawer}
              className="lg:hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 rounded-lg bg-[#0B193C] hover:bg-[#0099D6] text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FACC15]"
              aria-label="Abrir menu de categorias"
            >
              <Menu className="w-5 h-5 shrink-0" />
              <span className="hidden sm:inline text-xs font-semibold tracking-wide whitespace-nowrap">
                Categorias
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectDepartment('all');
                onSearchChange('');
              }}
              className="flex items-center gap-2.5 text-left group focus-visible:outline-2 focus-visible:outline-[#FACC15] rounded-lg pr-1 cursor-pointer"
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white p-0.5 ring-2 ring-white/90 shadow-sm shrink-0 overflow-hidden transition-transform duration-200 group-hover:scale-105">
                <img
                  src="/assets/aistudio/logo_distribuidora_d830dac3.png"
                  alt="PRAGH LOPES Distribuidora"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <div className="min-w-0">
                <span className="block font-display text-sm sm:text-base lg:text-lg font-extrabold tracking-tight text-white whitespace-nowrap leading-none">
                  PRAGH LOPES
                </span>
                <span className="hidden sm:block text-[11px] font-medium text-[#7DD3FC] tracking-wide whitespace-nowrap mt-0.5">
                  Distribuidora Atacadista
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Quick Horizontal Menu */}
          <nav
            aria-label="Acesso rápido de departamentos"
            className="hidden xl:flex items-center gap-6 shrink-0"
          >
            {quickNavItems.map((item) => {
              const isActive = activeDepartment === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectDepartment(item.id)}
                  className={`relative py-1.5 text-xs font-bold tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#FACC15]'
                      : 'text-slate-100 hover:text-[#0099D6]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#FACC15] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Desktop / Tablet Search Bar with Gold Yellow Accent */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-md lg:max-w-lg items-stretch rounded-lg overflow-hidden border-2 border-[#FACC15] bg-white shadow-xs focus-within:ring-2 focus-within:ring-[#0099D6]"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar produto, código SKU ou linha..."
              aria-label="Buscar no catálogo atacadista"
              className="flex-1 min-w-0 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Limpar busca"
                className="px-2 text-slate-400 hover:text-slate-700 bg-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Pesquisar catálogo"
              className="px-4 bg-[#FACC15] hover:bg-[#EAB308] text-[#0B193C] font-bold flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>

          {/* Right Actions: Mobile Search Toggle + Direct Support + Quotation Cart Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              aria-label={mobileSearchOpen ? 'Fechar busca' : 'Abrir busca'}
              aria-expanded={mobileSearchOpen}
              className={`md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border transition-colors ${
                mobileSearchOpen || searchQuery
                  ? 'bg-[#FACC15] text-[#0B193C] border-[#FACC15]'
                  : 'bg-[#0B193C] text-white border-[#27408B] hover:bg-[#0099D6]'
              }`}
            >
              {mobileSearchOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Search className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenInquiry}
              title="Atendimento / Consultar Preços"
              className="hidden lg:inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg bg-[#0B193C] hover:bg-[#0099D6] border border-white/15 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#FACC15] shrink-0" />
              <span>Consultar Preços</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 min-h-[44px] px-3 sm:px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FACC15]"
            >
              <ShoppingBag className="w-5 h-5 shrink-0" />
              <span className="text-xs sm:text-sm font-bold">Cotação</span>
              <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-md bg-[#0B193C] text-white font-mono-tabular text-xs font-bold">
                {totalPackages}
              </span>
            </button>
          </div>
        </div>

        {/* Expandable Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden bg-[#0B193C] px-3 py-2.5 border-t border-[#1E3A8A]">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-stretch rounded-lg overflow-hidden border-2 border-[#FACC15] bg-white"
            >
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar produto ou código SKU..."
                autoFocus
                aria-label="Buscar produto no celular"
                className="flex-1 min-w-0 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Limpar busca"
                  className="px-2.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Confirmar busca"
                className="px-3.5 bg-[#FACC15] text-[#0B193C] flex items-center justify-center"
              >
                <Search className="w-4 h-4 stroke-[2.5]" />
              </button>
            </form>
          </div>
        )}

        {/* Compact Desktop Secondary Nav for lg (1024-1279px) */}
        <div className="hidden lg:flex xl:hidden bg-[#0B193C] px-6 py-1.5 border-t border-white/10 items-center gap-6">
          {quickNavItems.map((item) => {
            const isActive = activeDepartment === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectDepartment(item.id)}
                className={`text-xs font-bold tracking-wider whitespace-nowrap transition-colors cursor-pointer ${
                  isActive ? 'text-[#FACC15]' : 'text-slate-200 hover:text-[#0099D6]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <span className="sr-only">{departments.length} departamentos carregados</span>
      </header>
    </>
  );
};

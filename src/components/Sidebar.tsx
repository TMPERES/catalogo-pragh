import React, { useMemo } from 'react';
import { ChevronDown, ChevronRight, CornerDownRight, Layers, MessageCircle, X } from 'lucide-react';
import { Department, DepartmentId } from '../types';

interface SidebarProps {
  departments: Department[];
  activeDepartment: DepartmentId;
  onSelectDepartment: (id: DepartmentId) => void;
  productCounts: Record<DepartmentId, number>;
  isMobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  onOpenInquiry: () => void;
}

const PINNED_TOP_IDS = new Set(['all', 'promocoes', 'natal', 'novidades']);

export function isHighlightedDepartment(dept: Department): boolean {
  return (
    dept.id === 'novidades' ||
    dept.id === 'promocoes' ||
    dept.id === 'natal' ||
    /^\.:\s*.+\s*:\.$/.test(dept.label.trim())
  );
}

export const Sidebar: React.FC<SidebarProps> = ({
  departments,
  activeDepartment,
  onSelectDepartment,
  productCounts,
  isMobileDrawerOpen,
  onCloseMobileDrawer,
  onOpenInquiry,
}) => {
  const handleSelect = (id: DepartmentId) => {
    onSelectDepartment(id);
    onCloseMobileDrawer();
  };

  // Separa categorias principais das subcategorias e garante que todo .: DESTAQUE :. fique no topo
  const { rootDepartments, childrenMap } = useMemo(() => {
    const validIds = new Set(departments.map((d) => d.id));
    const map: Record<DepartmentId, Department[]> = {};
    const allRoots: Department[] = [];

    departments.forEach((dept) => {
      if (dept.parentId && validIds.has(dept.parentId) && dept.parentId !== dept.id) {
        if (!map[dept.parentId]) map[dept.parentId] = [];
        map[dept.parentId].push(dept);
      } else {
        allRoots.push(dept);
      }
    });

    const firstAll = allRoots.filter((d) => d.id === 'all');
    const highlightedRoots = allRoots.filter(
      (d) =>
        d.id !== 'all' &&
        (PINNED_TOP_IDS.has(d.id) || isHighlightedDepartment(d))
    );
    const regularRoots = allRoots.filter(
      (d) =>
        d.id !== 'all' &&
        !PINNED_TOP_IDS.has(d.id) &&
        !isHighlightedDepartment(d)
    );

    return {
      rootDepartments: [...firstAll, ...highlightedRoots, ...regularRoots],
      childrenMap: map,
    };
  }, [departments]);

  const renderDepartmentList = (isDrawer: boolean) => (
    <div className="flex flex-col h-full bg-[#0B193C] text-white">
      {/* Sidebar Header */}
      <div className="px-4 py-3.5 bg-[#162A63] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#0099D6] shrink-0" />
          <span className="font-display text-xs font-bold tracking-wider uppercase text-white">
            Departamentos
          </span>
        </div>
        {isDrawer && (
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            aria-label="Fechar menu de departamentos"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Department Links with Subcategory Tree */}
      <nav
        aria-label="Menu de Departamentos"
        className="flex-1 overflow-y-auto py-2 divide-y divide-white/5"
      >
        {rootDepartments.map((dept) => {
          const subcats = childrenMap[dept.id] || [];
          const hasSubcats = subcats.length > 0;
          const isActive = activeDepartment === dept.id;
          const hasActiveSub = subcats.some((s) => s.id === activeDepartment);
          const isExpanded = isActive || hasActiveSub;
          const isHighlight = isHighlightedDepartment(dept);
          const count = productCounts[dept.id] ?? 0;

          return (
            <div key={dept.id}>
              <button
                type="button"
                onClick={() => handleSelect(dept.id)}
                className={`w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0099D6] text-white font-bold'
                    : hasActiveSub
                    ? 'bg-[#162A63] text-[#38BDF8] font-bold'
                    : isHighlight
                    ? 'text-[#FACC15] hover:bg-[#162A63] font-bold'
                    : 'text-slate-100 hover:bg-[#162A63] hover:text-[#38BDF8] font-medium'
                }`}
              >
                <span className="text-[12px] tracking-wide uppercase leading-snug">
                  {dept.label}
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  <span
                    className={`font-mono-tabular text-[11px] ${
                      isActive ? 'text-white/95' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                  {hasSubcats ? (
                    isExpanded ? (
                      <ChevronDown
                        className={`w-3.5 h-3.5 ${
                          isActive ? 'text-white' : 'text-[#38BDF8]'
                        }`}
                      />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    )
                  ) : (
                    <ChevronRight
                      className={`w-3.5 h-3.5 ${
                        isActive ? 'text-white' : 'text-slate-500'
                      }`}
                    />
                  )}
                </span>
              </button>

              {/* Subcategories Dropdown / Accordion */}
              {hasSubcats && isExpanded && (
                <div className="bg-[#07112B]/90 border-t border-white/5 py-1">
                  {subcats.map((sub) => {
                    const isSubActive = activeDepartment === sub.id;
                    const subCount = productCounts[sub.id] ?? 0;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelect(sub.id)}
                        className={`w-full min-h-[38px] pl-6 pr-4 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                          isSubActive
                            ? 'bg-[#0099D6] text-white font-bold'
                            : 'text-slate-300 hover:bg-[#162A63]/70 hover:text-white font-medium'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 text-[11px] tracking-wide uppercase leading-snug">
                          <CornerDownRight
                            className={`w-3 h-3 shrink-0 ${
                              isSubActive ? 'text-white' : 'text-[#0099D6]'
                            }`}
                          />
                          <span>{sub.label}</span>
                        </span>
                        <span
                          className={`font-mono-tabular text-[10px] shrink-0 ${
                            isSubActive ? 'text-white/95' : 'text-slate-400'
                          }`}
                        >
                          {subCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Institutional Wholesale Footer Info inside Sidebar */}
      <div className="p-4 bg-[#07112B] border-t border-white/10 text-xs text-slate-300 space-y-2.5">
        <p className="font-bold text-[#FACC15] uppercase text-[11px] tracking-wide">
          Atendimento Lojistas e CNPJ
        </p>
        <p className="text-[11px] text-slate-300 leading-relaxed">
          Venda exclusiva no atacado em caixas e fardos fechados. Consulte
          valores mediante identificação da loja e CNPJ.
        </p>
        <button
          type="button"
          onClick={() => {
            onCloseMobileDrawer();
            onOpenInquiry();
          }}
          className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Consultar Preços</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar (240px) */}
      <aside className="hidden lg:block w-[240px] shrink-0 border-r border-[#0B193C] bg-[#0B193C]">
        <div className="sticky top-16 h-[calc(100vh-4rem)]">
          {renderDepartmentList(false)}
        </div>
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {isMobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Departamentos do Catálogo"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px] transition-opacity"
            onClick={onCloseMobileDrawer}
          />
          <div className="relative z-10 w-[285px] max-w-[85vw] h-full shadow-2xl">
            {renderDepartmentList(true)}
          </div>
        </div>
      )}
    </>
  );
};
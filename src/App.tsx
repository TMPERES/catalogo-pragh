import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Home, SearchX, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import {
  CartItem,
  CatalogSettings,
  CatalogState,
  CnpjPortfolioEntry,
  CoastalCity,
  Department,
  DepartmentId,
  HeroBanner,
  Product,
  Seller,
  SortOption,
} from './types';
import { catalogService } from './services/catalogService';
import { getProductBadge, normalizeSellerCode } from './utils/format';
import { Header } from './components/Header';
import { Sidebar, isHighlightedDepartment } from './components/Sidebar';
import { HeroBannerCarousel } from './components/HeroBannerCarousel';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { WhatsAppInquiryModal } from './components/WhatsAppInquiryModal';
import { Footer } from './components/Footer';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminDashboard } from './components/admin/AdminDashboard';

function isAdminPath(): boolean {
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => isAdminPath());
  const [isAdminAuth, setIsAdminAuth] = useState<boolean>(() =>
    catalogService.isAdminAuthenticated()
  );
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState<boolean>(false);

  const [catalogState, setCatalogState] = useState<CatalogState>(() =>
    catalogService.getCatalogState()
  );

  // Sincroniza o catálogo com o Supabase ao abrir a aplicação
  useEffect(() => {
    let isMounted = true;
    catalogService.fetchRemoteCatalogState().then((remoteState) => {
      if (isMounted && remoteState) {
        setCatalogState(remoteState);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const [activeDepartment, setActiveDepartment] = useState<DepartmentId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [showAllCatalogOnHome, setShowAllCatalogOnHome] = useState<boolean>(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [inquirySubject, setInquirySubject] = useState<string | undefined>(
    undefined
  );
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const catalogGridRef = useRef<HTMLDivElement | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => catalogService.getCart());
  const initialForm = useMemo(() => catalogService.getRetailerForm(), []);
  const [storeName, setStoreName] = useState<string>(initialForm.storeName);
  const [cnpj, setCnpj] = useState<string>(initialForm.cnpj);
  const [city, setCity] = useState<CoastalCity | ''>(initialForm.city);

  const [activeSellerCode, setActiveSellerCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const paramCode = params.get('v');
    if (paramCode) {
      const normalized = normalizeSellerCode(paramCode);
      if (normalized) {
        catalogService.saveActiveSellerCode(normalized);
        return normalized;
      }
    }
    return catalogService.getActiveSellerCode();
  });

  useEffect(() => {
    const handlePopState = () => {
      setIsAdminRoute(isAdminPath());
      const params = new URLSearchParams(window.location.search);
      const paramCode = params.get('v');
      if (paramCode) {
        const normalized = normalizeSellerCode(paramCode);
        if (normalized) {
          catalogService.saveActiveSellerCode(normalized);
          setActiveSellerCode(normalized);
        }
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    catalogService.saveCart(cart);
  }, [cart]);

  useEffect(() => {
    catalogService.saveRetailerForm({ storeName, cnpj, city });
  }, [storeName, cnpj, city]);

  const sessionSeller = useMemo(() => {
    if (!activeSellerCode) return null;
    return (
      catalogState.sellers.find(
        (s) =>
          normalizeSellerCode(s.code) === activeSellerCode && s.active !== false
      ) || null
    );
  }, [activeSellerCode, catalogState.sellers]);

  const effectiveWhatsappNumber = sessionSeller
    ? sessionSeller.whatsappNumber
    : catalogState.settings.whatsappNumber;

  const openSecretAdmin = () => {
    if (isAdminAuth) {
      navigateToAdmin();
    } else {
      setIsAdminLoginOpen(true);
    }
  };

  const navigateToAdmin = () => {
    if (!isAdminPath()) {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminRoute(true);
    window.scrollTo({ top: 0 });
  };

  const navigateToStore = () => {
    if (isAdminPath()) {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    window.scrollTo({ top: 0 });
  };

  // Public visible products only
  const visibleProducts = useMemo(
    () => catalogState.products.filter((p) => p.active !== false),
    [catalogState.products]
  );

  // Mapa de subcategorias por departamento pai
  const subdepartmentsByParent = useMemo(() => {
    const map: Record<DepartmentId, Department[]> = {};
    catalogState.departments.forEach((dept) => {
      if (dept.parentId) {
        if (!map[dept.parentId]) map[dept.parentId] = [];
        map[dept.parentId].push(dept);
      }
    });
    return map;
  }, [catalogState.departments]);

  const rootDepartments = useMemo(() => {
    const validIds = new Set(catalogState.departments.map((d) => d.id));
    const roots = catalogState.departments.filter(
      (d) => !d.parentId || !validIds.has(d.parentId) || d.parentId === d.id
    );
    const allRoot = roots.filter((d) => d.id === 'all');
    const highlighted = roots.filter(
      (d) => d.id !== 'all' && isHighlightedDepartment(d)
    );
    const regular = roots.filter(
      (d) => d.id !== 'all' && !isHighlightedDepartment(d)
    );
    return [...allRoot, ...highlighted, ...regular];
  }, [catalogState.departments]);

  const productCounts = useMemo(() => {
    const counts: Record<DepartmentId, number> = {};
    catalogState.departments.forEach((dept) => {
      if (dept.id === 'all') {
        counts[dept.id] = visibleProducts.length;
      } else if (dept.id === 'novidades') {
        counts[dept.id] = visibleProducts.filter(
          (p) => p.isNew || getProductBadge(p) === 'NOVIDADE'
        ).length;
      } else if (dept.id === 'promocoes') {
        counts[dept.id] = visibleProducts.filter(
          (p) => p.isPromo || getProductBadge(p) === 'PROMOÇÃO'
        ).length;
      } else if (dept.id === 'natal') {
        counts[dept.id] = visibleProducts.filter(
          (p) => p.isNatal || p.department === 'natal'
        ).length;
      } else {
        const childIds = (subdepartmentsByParent[dept.id] || []).map((c) => c.id);
        counts[dept.id] = visibleProducts.filter(
          (p) => p.department === dept.id || childIds.includes(p.department)
        ).length;
      }
    });
    return counts;
  }, [catalogState.departments, visibleProducts, subdepartmentsByParent]);

  const isHomeAltoGiroOnly =
    activeDepartment === 'all' && !searchQuery.trim() && !showAllCatalogOnHome;

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const activeChildIds = (subdepartmentsByParent[activeDepartment] || []).map(
      (c) => c.id
    );

    const list = visibleProducts.filter((product) => {
      if (isHomeAltoGiroOnly) {
        return getProductBadge(product) === 'ALTO GIRO';
      }

      let matchesDept = true;
      if (activeDepartment === 'novidades') {
        matchesDept =
          Boolean(product.isNew) || getProductBadge(product) === 'NOVIDADE';
      } else if (activeDepartment === 'promocoes') {
        matchesDept =
          Boolean(product.isPromo) || getProductBadge(product) === 'PROMOÇÃO';
      } else if (activeDepartment === 'natal') {
        matchesDept =
          Boolean(product.isNatal) || product.department === 'natal';
      } else if (activeDepartment !== 'all') {
        matchesDept =
          product.department === activeDepartment ||
          activeChildIds.includes(product.department);
      }

      if (!matchesDept) return false;
      if (!query) return true;

      return (
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.specs.toLowerCase().includes(query)
      );
    });

    const sorted = [...list];
    if (sortBy === 'az') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    } else if (sortBy === 'highlights') {
      sorted.sort((a, b) => {
        const score = (p: Product) => (getProductBadge(p) ? 1 : 0);
        return score(b) - score(a);
      });
    }

    return sorted;
  }, [
    visibleProducts,
    activeDepartment,
    searchQuery,
    sortBy,
    subdepartmentsByParent,
    isHomeAltoGiroOnly,
  ]);

  const currentDepartmentObj = useMemo(
    () =>
      catalogState.departments.find((d) => d.id === activeDepartment) ||
      catalogState.departments[0],
    [catalogState.departments, activeDepartment]
  );

  const parentOfCurrentDept = useMemo(() => {
    if (!currentDepartmentObj?.parentId) return null;
    return (
      catalogState.departments.find((d) => d.id === currentDepartmentObj.parentId) ||
      null
    );
  }, [catalogState.departments, currentDepartmentObj]);

  // Subcategorias do grupo ativo (para exibir pílulas rápidas na vitrine)
  const activeGroupSubcategories = useMemo(() => {
    const rootId = parentOfCurrentDept ? parentOfCurrentDept.id : currentDepartmentObj?.id;
    if (!rootId || rootId === 'all') return [];
    return subdepartmentsByParent[rootId] || [];
  }, [parentOfCurrentDept, currentDepartmentObj, subdepartmentsByParent]);

  const selectedQuantities = useMemo(() => {
    const map: Record<string, number> = {};
    cart.forEach((item) => {
      map[item.product.id] = Math.max(1, item.boxes || 1);
    });
    return map;
  }, [cart]);

  const handleAddToCart = (product: Product, quantity = 1) => {
    const validQty = Math.max(1, Math.floor(quantity) || 1);
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, boxes: validQty } : item
        );
      }
      return [...prev, { product, boxes: validQty }];
    });
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    const validQty = Math.max(1, Math.floor(quantity) || 1);
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, boxes: validQty } : item
      )
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleSelectDepartment = (id: DepartmentId) => {
    setActiveDepartment(id);
    if (id === 'all') {
      setShowAllCatalogOnHome(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBannerSelectCategory = (categoryId: string) => {
    const exists = catalogState.departments.some((d) => d.id === categoryId);
    setActiveDepartment(exists ? categoryId : 'all');
    if (!exists || categoryId === 'all') {
      setShowAllCatalogOnHome(true);
    }
    setSearchQuery('');
    window.setTimeout(() => {
      catalogGridRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 50);
  };

  const openGeneralInquiry = () => {
    setInquirySubject(undefined);
    setIsInquiryOpen(true);
  };

  const openProductInquiry = (product: Product, quantity = 1) => {
    const validQty = Math.max(1, Math.floor(quantity) || 1);
    setInquirySubject(
      `Solicito valores no atacado para ${validQty} ${
        validQty === 1 ? 'unidade' : 'unidades'
      } do item [SKU ${product.sku}] ${product.name}.`
    );
    setIsInquiryOpen(true);
  };

  // Admin persistence handlers via catalogService
  const handleSaveProducts = (products: Product[]) => {
    const next = catalogService.saveProducts(products);
    setCatalogState(next);
  };

  const handleSaveDepartments = (departments: Department[]) => {
    const next = catalogService.saveDepartments(departments);
    setCatalogState(next);
    if (!departments.some((d) => d.id === activeDepartment)) {
      setActiveDepartment('all');
    }
  };

  const handleSaveBanners = (banners: HeroBanner[]) => {
    const next = catalogService.saveBanners(banners);
    setCatalogState(next);
  };

  const handleSaveSettings = (settings: CatalogSettings) => {
    const next = catalogService.saveSettings(settings);
    setCatalogState(next);
  };

  const handleSaveSellers = (sellers: Seller[]) => {
    const next = catalogService.saveSellers(sellers);
    setCatalogState(next);
  };

  const handleSavePortfolio = (entries: CnpjPortfolioEntry[]) => {
    const next = catalogService.saveCnpjPortfolio(entries);
    setCatalogState(next);
  };

  const handleAssignCnpjToSeller = (params: {
    cnpj: string;
    storeName: string;
    sellerCode: string;
  }) => {
    const { state, assigned } = catalogService.assignCnpjIfNew(params);
    if (assigned) {
      setCatalogState(state);
    }
  };

  const handleCatalogReplaced = (nextState: CatalogState) => {
    setCatalogState(nextState);
    setActiveDepartment('all');
    setShowAllCatalogOnHome(false);
  };

  // Render Admin Route (/admin)
  if (isAdminRoute && isAdminAuth) {
    return (
      <AdminDashboard
        catalogState={catalogState}
        onSaveProducts={handleSaveProducts}
        onSaveDepartments={handleSaveDepartments}
        onSaveBanners={handleSaveBanners}
        onSaveSellers={handleSaveSellers}
        onSavePortfolio={handleSavePortfolio}
        onSaveSettings={handleSaveSettings}
        onCatalogReplaced={handleCatalogReplaced}
        onBackToStore={navigateToStore}
        onLogout={() => {
          catalogService.setAdminAuthenticated(false);
          setIsAdminAuth(false);
          navigateToStore();
        }}
      />
    );
  }

  const selectedProductDeptLabel = selectedProduct
    ? (() => {
        const dept = catalogState.departments.find(
          (d) => d.id === selectedProduct.department
        );
        if (!dept) return '';
        if (dept.parentId) {
          const parent = catalogState.departments.find((d) => d.id === dept.parentId);
          if (parent) return `${parent.label} / ${dept.label}`;
        }
        return dept.label;
      })()
    : '';

  const showHeroBanner = activeDepartment === 'all' && !searchQuery.trim();

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Top Portal Header */}
      <Header
        activeDepartment={activeDepartment}
        onSelectDepartment={handleSelectDepartment}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenMobileDrawer={() => setIsMobileDrawerOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenInquiry={openGeneralInquiry}
        totalPackages={cart.length}
        departments={catalogState.departments}
      />

      {/* Mobile & Tablet Thumb-Friendly Horizontal Category Strip */}
      <div className="lg:hidden bg-[#0B193C] border-b border-[#162A63]">
        <div
          className="flex items-center gap-2 px-3 py-2.5 overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Navegação rápida por categorias"
        >
          {rootDepartments.map((dept) => {
            const isActive =
              activeDepartment === dept.id ||
              parentOfCurrentDept?.id === dept.id;
            const isHighlight = isHighlightedDepartment(dept);
            return (
              <button
                key={dept.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectDepartment(dept.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0099D6] text-white shadow-xs'
                    : isHighlight
                    ? 'bg-[#162A63] text-[#FACC15] border border-[#FACC15]/40 hover:bg-[#1E3A8A]'
                    : 'bg-[#162A63] text-slate-200 hover:bg-[#1E3A8A] hover:text-white'
                }`}
              >
                {dept.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Wholesale Portal Layout */}
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        {/* Left Sidebar (Desktop Fixed 240px + Mobile Drawer) */}
        <Sidebar
          departments={catalogState.departments}
          activeDepartment={activeDepartment}
          onSelectDepartment={handleSelectDepartment}
          productCounts={productCounts}
          isMobileDrawerOpen={isMobileDrawerOpen}
          onCloseMobileDrawer={() => setIsMobileDrawerOpen(false)}
        />

        {/* Right Catalog Content Area */}
        <main className="flex-1 min-w-0 bg-white flex flex-col">
          {/* Seasonal Hero Banner Carousel (Initial Storefront View) */}
          {showHeroBanner && (
            <HeroBannerCarousel
              banners={catalogState.banners}
              onSelectCategory={handleBannerSelectCategory}
            />
          )}

          {/* Breadcrumb Bar (#F1F5F9) */}
          <div
            ref={catalogGridRef}
            className={`bg-[#F1F5F9] border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 ${
              showHeroBanner ? 'mt-4 border-t' : ''
            }`}
          >
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 min-w-0 flex-wrap"
            >
              <button
                type="button"
                onClick={() => {
                  setActiveDepartment('all');
                  setShowAllCatalogOnHome(false);
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-1 text-[#162A63] hover:text-[#0099D6] transition-colors cursor-pointer shrink-0"
              >
                <Home className="w-3.5 h-3.5" />
                <span>HOME</span>
              </button>

              {parentOfCurrentDept && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <button
                    type="button"
                    onClick={() => handleSelectDepartment(parentOfCurrentDept.id)}
                    className="text-[#162A63] hover:text-[#0099D6] font-bold uppercase transition-colors cursor-pointer"
                  >
                    {parentOfCurrentDept.label}
                  </button>
                </>
              )}

              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-[#0B193C] font-bold uppercase truncate">
                {isHomeAltoGiroOnly ? 'DESTAQUES ALTO GIRO' : currentDepartmentObj.label}
              </span>
            </nav>

            {/* Sort & Count Controls */}
            <div className="flex items-center gap-3 ml-auto">
              <span className="text-xs text-slate-500 font-mono-tabular whitespace-nowrap">
                {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'item' : 'itens'}
              </span>

              <div className="flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0 hidden sm:block" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Ordenar produtos"
                  className="text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                >
                  <option value="default">Ordenar: Padrão</option>
                  <option value="highlights">Destaques e Alto Giro</option>
                  <option value="az">Ordem Alfabética (A-Z)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Department Title Header + Subcategory Filter Pills */}
          <div className="px-4 sm:px-6 pt-5 pb-3 border-b border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#162A63] uppercase tracking-tight">
                  {isHomeAltoGiroOnly
                    ? 'PRODUTOS ALTO GIRO'
                    : currentDepartmentObj.label}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  {isHomeAltoGiroOnly
                    ? 'Seleção dos itens de maior giro e saída rápida para revenda no atacado.'
                    : currentDepartmentObj.description}
                </p>
              </div>

              {activeDepartment === 'all' && !searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setShowAllCatalogOnHome((prev) => !prev)}
                  className="text-xs font-bold text-[#0099D6] hover:text-[#162A63] hover:underline cursor-pointer self-start sm:self-auto"
                >
                  {isHomeAltoGiroOnly
                    ? `Ver catálogo completo (${visibleProducts.length} itens)`
                    : 'Mostrar apenas Alto Giro'}
                </button>
              )}

              {searchQuery.trim() && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span>
                    Busca:{' '}
                    <strong className="text-[#162A63]">"{searchQuery}"</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[#0099D6] font-semibold hover:underline cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              )}
            </div>

            {/* Pílulas de Subcategorias (exibidas quando a categoria possui subcategorias) */}
            {activeGroupSubcategories.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap pt-1">
                {(() => {
                  const rootDept =
                    parentOfCurrentDept || currentDepartmentObj;
                  const isRootSelected = activeDepartment === rootDept.id;
                  return (
                    <button
                      type="button"
                      onClick={() => handleSelectDepartment(rootDept.id)}
                      className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        isRootSelected
                          ? 'bg-[#162A63] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      Todos em {rootDept.shortLabel} ({productCounts[rootDept.id] ?? 0})
                    </button>
                  );
                })()}

                {activeGroupSubcategories.map((sub) => {
                  const isSubSelected = activeDepartment === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSelectDepartment(sub.id)}
                      className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        isSubSelected
                          ? 'bg-[#0099D6] text-white'
                          : 'bg-sky-50 border border-sky-200 text-[#162A63] hover:bg-sky-100'
                      }`}
                    >
                      {sub.shortLabel} ({productCounts[sub.id] ?? 0})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Product Grid */}
          <div className="p-3.5 sm:p-5 lg:p-6 flex-1">
            {filteredProducts.length === 0 ? (
              <div className="py-16 px-4 text-center border border-dashed border-slate-300 rounded-xl bg-slate-50/60 space-y-3">
                <SearchX className="w-10 h-10 mx-auto text-slate-400" />
                <p className="font-display text-base font-bold text-[#162A63]">
                  {isHomeAltoGiroOnly
                    ? 'Nenhum produto marcado com o selo Alto Giro no momento'
                    : 'Nenhum produto encontrado para este filtro'}
                </p>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  {isHomeAltoGiroOnly
                    ? 'Marque produtos com o selo ALTO GIRO no painel administrativo ou navegue pelas categorias ao lado.'
                    : 'Tente buscar por outro termo, código SKU ou retorne para o catálogo completo.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDepartment('all');
                    setShowAllCatalogOnHome(true);
                    setSearchQuery('');
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#162A63] hover:bg-[#0B193C] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Ver Todos os Produtos
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={handleAddToCart}
                    onOpenDetail={setSelectedProduct}
                    isSelectedInCart={Boolean(selectedQuantities[product.id])}
                    cartQuantity={selectedQuantities[product.id]}
                  />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Institutional Footer */}
      <div className={cart.length > 0 ? 'pb-16 lg:pb-0' : ''}>
        <Footer
          whatsappNumber={effectiveWhatsappNumber}
          onOpenAdmin={openSecretAdmin}
          onOpenInquiry={openGeneralInquiry}
        />
      </div>

      {/* Sticky Bottom Quotation Bar on Mobile & Tablet whenever Cart has items */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0B193C] text-white border-t border-[#0099D6]/40 px-3 sm:px-5 py-2 shadow-[0_-4px_16px_rgba(11,25,60,0.22)]">
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <span className="block text-[11px] text-[#7DD3FC] font-medium leading-tight truncate">
                Lista de Cotação Atacado
              </span>
              <span className="font-mono-tabular text-xs font-bold text-white leading-tight">
                {cart.length}{' '}
                {cart.length === 1 ? 'produto selecionado' : 'produtos selecionados'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>Solicitar Valores no WhatsApp</span>
            </button>
          </div>
        </div>
      )}

      {/* Product Detail Quick-View Modal */}
      <ProductModal
        product={selectedProduct}
        departmentLabel={selectedProductDeptLabel}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onConsultProductPrice={openProductInquiry}
        isSelectedInCart={
          selectedProduct ? Boolean(selectedQuantities[selectedProduct.id]) : false
        }
        cartQuantity={
          selectedProduct ? selectedQuantities[selectedProduct.id] : undefined
        }
      />

      {/* Slide-Over Quotation Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        storeName={storeName}
        onStoreNameChange={setStoreName}
        cnpj={cnpj}
        onCnpjChange={setCnpj}
        city={city}
        onCityChange={setCity}
        defaultWhatsappNumber={catalogState.settings.whatsappNumber}
        sellers={catalogState.sellers}
        cnpjPortfolio={catalogState.cnpjPortfolio}
        sessionSeller={sessionSeller}
        onAssignCnpjToSeller={handleAssignCnpjToSeller}
      />

      {/* Direct Support / Price Table Request Modal */}
      <WhatsAppInquiryModal
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
        storeName={storeName}
        onStoreNameChange={setStoreName}
        cnpj={cnpj}
        onCnpjChange={setCnpj}
        city={city}
        onCityChange={setCity}
        defaultWhatsappNumber={catalogState.settings.whatsappNumber}
        sellers={catalogState.sellers}
        cnpjPortfolio={catalogState.cnpjPortfolio}
        sessionSeller={sessionSeller}
        onAssignCnpjToSeller={handleAssignCnpjToSeller}
        subject={inquirySubject}
      />

      {/* Discreet Admin Login Modal */}
      <AdminLogin
        isOpen={isAdminLoginOpen || (isAdminRoute && !isAdminAuth)}
        expectedPassword={catalogState.settings.adminPassword}
        onSuccess={() => {
          catalogService.setAdminAuthenticated(true);
          setIsAdminAuth(true);
          setIsAdminLoginOpen(false);
          navigateToAdmin();
        }}
        onClose={() => {
          setIsAdminLoginOpen(false);
          if (isAdminRoute && !isAdminAuth) {
            navigateToStore();
          }
        }}
      />
    </div>
  );
}
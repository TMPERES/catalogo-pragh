import React, { useState } from 'react';
import {
  ArrowLeft,
  FileDown,
  FolderTree,
  Image as ImageIcon,
  LogOut,
  Package,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  CatalogSettings,
  CatalogState,
  CnpjPortfolioEntry,
  Department,
  HeroBanner,
  Product,
  Seller,
} from '../../types';
import { openPrintableCatalogPdf } from '../../utils/catalogPdfGenerator';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminCategoriesTab } from './AdminCategoriesTab';
import { AdminBannersTab } from './AdminBannersTab';
import { AdminSellersTab } from './AdminSellersTab';
import { AdminPortfolioTab } from './AdminPortfolioTab';
import { AdminSettingsTab } from './AdminSettingsTab';

type AdminTab =
  | 'products'
  | 'categories'
  | 'banners'
  | 'sellers'
  | 'portfolio'
  | 'settings';

interface AdminDashboardProps {
  catalogState: CatalogState;
  onSaveProducts: (products: Product[]) => void;
  onSaveDepartments: (departments: Department[]) => void;
  onSaveBanners: (banners: HeroBanner[]) => void;
  onSaveSellers: (sellers: Seller[]) => void;
  onSavePortfolio: (entries: CnpjPortfolioEntry[]) => void;
  onSaveSettings: (settings: CatalogSettings) => void;
  onCatalogReplaced: (nextState: CatalogState) => void;
  onBackToStore: () => void;
  onLogout: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  catalogState,
  onSaveProducts,
  onSaveDepartments,
  onSaveBanners,
  onSaveSellers,
  onSavePortfolio,
  onSaveSettings,
  onCatalogReplaced,
  onBackToStore,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('products');

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'products',
      label: 'Gerenciar Produtos',
      icon: <Package className="w-4 h-4 shrink-0" />,
      badge: catalogState.products.length,
    },
    {
      id: 'categories',
      label: 'Gerenciar Categorias',
      icon: <FolderTree className="w-4 h-4 shrink-0" />,
      badge: catalogState.departments.length,
    },
    {
      id: 'banners',
      label: 'Banners Sazonais',
      icon: <ImageIcon className="w-4 h-4 shrink-0" />,
      badge: catalogState.banners.filter((b) => b.active).length,
    },
    {
      id: 'sellers',
      label: 'Vendedores',
      icon: <Users className="w-4 h-4 shrink-0" />,
      badge: catalogState.sellers.length,
    },
    {
      id: 'portfolio',
      label: 'Carteira (CNPJ)',
      icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
      badge: catalogState.cnpjPortfolio.length,
    },
    {
      id: 'settings',
      label: 'Configurações & Backup',
      icon: <Settings className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 bg-[#162A63] text-white border-b border-[#0B193C] shadow-sm">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-white p-0.5 ring-2 ring-white/90 shrink-0 overflow-hidden">
              <img
                src="/assets/aistudio/logo_distribuidora_d830dac3.png"
                alt="PRAGH LOPES Distribuidora"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-extrabold tracking-tight truncate">
                Painel Administrativo — PRAGH LOPES
              </h1>
              <p className="text-[11px] text-[#7DD3FC] truncate">
                Gestão de Produtos, Categorias, Banners, Vendedores e Carteira CNPJ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openPrintableCatalogPdf(catalogState)}
              title="Gerar Catálogo Visual em PDF com todas as categorias e produtos ativos"
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Gerar Catálogo PDF</span>
              <span className="md:hidden">PDF</span>
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B193C] hover:bg-[#0099D6] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Ver Vitrine</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        {/* Responsive Horizontal Tabs Bar */}
        <div className="bg-[#0B193C] border-t border-white/10">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[44px] px-3.5 py-2.5 text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#FACC15] text-[#FACC15] bg-[#162A63]/60'
                      : 'border-transparent text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {typeof tab.badge === 'number' && (
                    <span
                      className={`font-mono-tabular text-[10px] px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-[#FACC15] text-[#0B193C]'
                          : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Active Tab Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-5 sm:py-6">
        {activeTab === 'products' && (
          <AdminProductsTab
            products={catalogState.products}
            departments={catalogState.departments}
            onSaveProducts={onSaveProducts}
          />
        )}

        {activeTab === 'categories' && (
          <AdminCategoriesTab
            departments={catalogState.departments}
            products={catalogState.products}
            onSaveDepartments={onSaveDepartments}
            onSaveProducts={onSaveProducts}
          />
        )}

        {activeTab === 'banners' && (
          <AdminBannersTab
            banners={catalogState.banners}
            departments={catalogState.departments}
            onSaveBanners={onSaveBanners}
          />
        )}

        {activeTab === 'sellers' && (
          <AdminSellersTab
            sellers={catalogState.sellers}
            cnpjPortfolio={catalogState.cnpjPortfolio}
            onSaveSellers={onSaveSellers}
          />
        )}

        {activeTab === 'portfolio' && (
          <AdminPortfolioTab
            cnpjPortfolio={catalogState.cnpjPortfolio}
            sellers={catalogState.sellers}
            onSavePortfolio={onSavePortfolio}
          />
        )}

        {activeTab === 'settings' && (
          <AdminSettingsTab
            settings={catalogState.settings}
            onSaveSettings={onSaveSettings}
            onCatalogReplaced={onCatalogReplaced}
          />
        )}
      </main>
    </div>
  );
};
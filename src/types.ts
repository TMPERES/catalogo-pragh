export type DepartmentId = string;

export interface Department {
  id: DepartmentId;
  label: string;
  shortLabel: string;
  description: string;
  isSystem?: boolean;
  parentId?: DepartmentId;
}

export type PackageType = 'Caixa' | 'Fardo';

export type ProductBadge = 'NOVIDADE' | 'ALTO GIRO' | 'PROMOÇÃO' | '';

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand?: string;
  department: string;
  packageType: PackageType;
  badge?: ProductBadge;
  isNew?: boolean;
  isPromo?: boolean;
  isNatal?: boolean;
  specs: string;
  dimensions?: string;
  imageUrl?: string;
  active?: boolean;
}

export type BannerTheme = 'natal' | 'black-friday' | 'verao' | 'institutional';

export interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ctaText: string;
  targetCategoryId: string;
  theme: BannerTheme;
  imageUrl?: string;
  active: boolean;
}

export interface Seller {
  id: string;
  name: string;
  code: string;
  whatsappNumber: string;
  active: boolean;
  createdAt: string;
}

export interface CnpjPortfolioEntry {
  id: string;
  cnpj: string;
  storeName: string;
  sellerCode: string;
  createdAt: string;
  autoAssigned?: boolean;
}

export interface CatalogSettings {
  whatsappNumber: string;
  adminPassword: string;
}

export interface CatalogState {
  departments: Department[];
  products: Product[];
  banners: HeroBanner[];
  settings: CatalogSettings;
  sellers: Seller[];
  cnpjPortfolio: CnpjPortfolioEntry[];
}

export interface CartItem {
  product: Product;
  boxes: number;
}

export type CoastalCity =
  | 'Santos'
  | 'São Vicente'
  | 'Praia Grande'
  | 'Guarujá'
  | 'Cubatão'
  | 'Mongaguá'
  | 'Itanhaém'
  | 'Peruíbe'
  | 'Bertioga';

export type SortOption = 'default' | 'az' | 'highlights';
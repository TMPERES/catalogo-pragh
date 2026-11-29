import {
  DEFAULT_BANNERS,
  DEFAULT_DEPARTMENTS,
  DEFAULT_PRODUCTS,
  DEFAULT_SETTINGS,
} from '../data/catalog';
import {
  CartItem,
  CatalogSettings,
  CatalogState,
  CnpjPortfolioEntry,
  CoastalCity,
  Department,
  HeroBanner,
  Product,
  Seller,
} from '../types';
import {
  normalizeCnpjDigits,
  normalizeSellerCode,
  normalizeWhatsappNumber,
} from '../utils/format';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const STORAGE_CATALOG_KEY = 'praghlopes_catalog_state_v5';
const STORAGE_CART_KEY = 'praghlopes_cart_v3';
const STORAGE_RETAILER_KEY = 'praghlopes_retailer_v2';
const STORAGE_ADMIN_SESSION_KEY = 'praghlopes_admin_auth_v1';
const STORAGE_ACTIVE_SELLER_KEY = 'praghlopes_active_seller_v1';

const SUPABASE_CATALOG_ROW_ID = 'pragh_lopes_main';
const SUPABASE_STORAGE_BUCKET = 'catalogo-imagens';

export interface RetailerFormState {
  storeName: string;
  cnpj: string;
  city: CoastalCity | '';
}

export interface CatalogBackupPayload {
  version: number;
  exportedAt: string;
  departments: Department[];
  products: Product[];
  banners: HeroBanner[];
  settings: CatalogSettings;
  sellers?: Seller[];
  cnpjPortfolio?: CnpjPortfolioEntry[];
}

function createDefaultCatalogState(): CatalogState {
  return {
    departments: [...DEFAULT_DEPARTMENTS],
    products: [...DEFAULT_PRODUCTS],
    banners: [...DEFAULT_BANNERS],
    settings: { ...DEFAULT_SETTINGS },
    sellers: [],
    cnpjPortfolio: [],
  };
}

function normalizeSellers(rawSellers: unknown): Seller[] {
  if (!Array.isArray(rawSellers)) return [];
  const seenCodes = new Set<string>();
  const result: Seller[] = [];

  for (const item of rawSellers) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Partial<Seller>;
    const code = normalizeSellerCode(raw.code || '');
    const name = (raw.name || '').trim();
    const whatsappNumber = normalizeWhatsappNumber(raw.whatsappNumber || '');
    if (!code || !name || !whatsappNumber || seenCodes.has(code)) continue;
    seenCodes.add(code);
    result.push({
      id: raw.id || `seller-${code}`,
      name,
      code,
      whatsappNumber,
      active: raw.active !== false,
      createdAt: raw.createdAt || new Date().toISOString(),
    });
  }
  return result;
}

function normalizePortfolio(rawPortfolio: unknown): CnpjPortfolioEntry[] {
  if (!Array.isArray(rawPortfolio)) return [];
  const seenCnpjs = new Set<string>();
  const result: CnpjPortfolioEntry[] = [];

  for (const item of rawPortfolio) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Partial<CnpjPortfolioEntry>;
    const cnpj = normalizeCnpjDigits(raw.cnpj || '');
    const sellerCode = normalizeSellerCode(raw.sellerCode || '');
    if (cnpj.length !== 14 || !sellerCode || seenCnpjs.has(cnpj)) continue;
    seenCnpjs.add(cnpj);
    result.push({
      id: raw.id || `cnpj-${cnpj}`,
      cnpj,
      storeName: (raw.storeName || '').trim() || 'Lojista Cadastrado',
      sellerCode,
      createdAt: raw.createdAt || new Date().toISOString(),
      autoAssigned: Boolean(raw.autoAssigned),
    });
  }
  return result;
}

function ensureSystemDepartments(rawDepartments: Department[]): Department[] {
  const hasNatal = rawDepartments.some((d) => d.id === 'natal');
  if (hasNatal) {
    return rawDepartments.map((d) =>
      d.id === 'natal' ? { ...d, isSystem: true } : d
    );
  }

  const natalDept: Department = {
    id: 'natal',
    label: '.: NATAL :.',
    shortLabel: 'Natal',
    description:
      'Iluminação decorativa, conjuntos para ceia e itens sazonais de fim de ano.',
    isSystem: true,
  };

  const insertIndex = Math.min(3, rawDepartments.length);
  return [
    ...rawDepartments.slice(0, insertIndex),
    natalDept,
    ...rawDepartments.slice(insertIndex),
  ];
}

function normalizeState(raw: Partial<CatalogState> | null | undefined): CatalogState {
  const fallback = createDefaultCatalogState();
  if (!raw || typeof raw !== 'object') {
    return {
      ...fallback,
      departments: ensureSystemDepartments(fallback.departments),
    };
  }

  const baseDepartments =
    Array.isArray(raw.departments) && raw.departments.length > 0
      ? raw.departments
      : fallback.departments;

  const departments = ensureSystemDepartments(baseDepartments);

  const products: Product[] =
    Array.isArray(raw.products) && raw.products.length > 0
      ? raw.products.map((p) => ({
          id: p.id,
          sku: p.sku,
          name: p.name,
          department: p.department,
          packageType: p.packageType === 'Fardo' ? ('Fardo' as const) : ('Caixa' as const),
          badge: p.badge,
          isNew: p.isNew,
          isPromo: p.isPromo,
          isNatal: p.isNatal,
          specs: p.specs,
          dimensions: p.dimensions,
          imageUrl: p.imageUrl,
          active: p.active !== false,
        }))
      : fallback.products;

  const banners = Array.isArray(raw.banners) ? raw.banners : fallback.banners;

  const settings: CatalogSettings = {
    whatsappNumber:
      typeof raw.settings?.whatsappNumber === 'string' && raw.settings.whatsappNumber.trim()
        ? raw.settings.whatsappNumber.trim()
        : fallback.settings.whatsappNumber,
    adminPassword:
      typeof raw.settings?.adminPassword === 'string' && raw.settings.adminPassword.trim()
        ? raw.settings.adminPassword.trim()
        : fallback.settings.adminPassword,
  };

  const sellers = normalizeSellers(raw.sellers);
  const cnpjPortfolio = normalizePortfolio(raw.cnpjPortfolio);

  return {
    departments,
    products,
    banners,
    settings,
    sellers,
    cnpjPortfolio,
  };
}

async function pushStateToSupabase(state: CatalogState): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await supabase.from('catalog_store').upsert(
      {
        id: SUPABASE_CATALOG_ROW_ID,
        data: state,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) {
      console.error('Erro ao sincronizar catálogo com Supabase:', error.message);
    }
  } catch (err) {
    console.error('Falha de rede ao salvar no Supabase:', err);
  }
}

export const catalogService = {
  getCatalogState(): CatalogState {
    try {
      const raw = localStorage.getItem(STORAGE_CATALOG_KEY);
      if (!raw) return normalizeState(createDefaultCatalogState());
      return normalizeState(JSON.parse(raw) as Partial<CatalogState>);
    } catch {
      return normalizeState(createDefaultCatalogState());
    }
  },

  async fetchRemoteCatalogState(): Promise<CatalogState | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    try {
      const { data, error } = await supabase
        .from('catalog_store')
        .select('data')
        .eq('id', SUPABASE_CATALOG_ROW_ID)
        .maybeSingle();

      if (error) {
        console.error('Erro ao buscar catálogo no Supabase:', error.message);
        return null;
      }

      if (!data || !data.data) {
        const currentLocal = this.getCatalogState();
        await pushStateToSupabase(currentLocal);
        return currentLocal;
      }

      const normalized = normalizeState(data.data as Partial<CatalogState>);
      try {
        localStorage.setItem(STORAGE_CATALOG_KEY, JSON.stringify(normalized));
      } catch {
        // ignore quota
      }
      return normalized;
    } catch (err) {
      console.error('Erro inesperado ao conectar ao Supabase:', err);
      return null;
    }
  },

  saveCatalogState(state: CatalogState): void {
    const normalized = normalizeState(state);
    try {
      localStorage.setItem(STORAGE_CATALOG_KEY, JSON.stringify(normalized));
    } catch {
      // Storage quota safeguard
    }
    void pushStateToSupabase(normalized);
  },

  saveProducts(products: Product[]): CatalogState {
    const current = this.getCatalogState();
    const next = { ...current, products };
    this.saveCatalogState(next);
    return next;
  },

  saveDepartments(departments: Department[]): CatalogState {
    const current = this.getCatalogState();
    const next = { ...current, departments: ensureSystemDepartments(departments) };
    this.saveCatalogState(next);
    return next;
  },

  saveBanners(banners: HeroBanner[]): CatalogState {
    const current = this.getCatalogState();
    const next = { ...current, banners };
    this.saveCatalogState(next);
    return next;
  },

  saveSettings(settings: CatalogSettings): CatalogState {
    const current = this.getCatalogState();
    const next = { ...current, settings };
    this.saveCatalogState(next);
    return next;
  },

  saveSellers(sellers: Seller[]): CatalogState {
    const current = this.getCatalogState();
    const next = { ...current, sellers: normalizeSellers(sellers) };
    this.saveCatalogState(next);
    return next;
  },

  saveCnpjPortfolio(cnpjPortfolio: CnpjPortfolioEntry[]): CatalogState {
    const current = this.getCatalogState();
    const next = { ...current, cnpjPortfolio: normalizePortfolio(cnpjPortfolio) };
    this.saveCatalogState(next);
    return next;
  },

  assignCnpjIfNew(params: {
    cnpj: string;
    storeName: string;
    sellerCode: string;
  }): { state: CatalogState; assigned: boolean } {
    const current = this.getCatalogState();
    const cnpjDigits = normalizeCnpjDigits(params.cnpj);
    const cleanCode = normalizeSellerCode(params.sellerCode);

    if (cnpjDigits.length !== 14 || !cleanCode) {
      return { state: current, assigned: false };
    }

    const exists = current.cnpjPortfolio.some(
      (entry) => normalizeCnpjDigits(entry.cnpj) === cnpjDigits
    );
    if (exists) {
      return { state: current, assigned: false };
    }

    const newEntry: CnpjPortfolioEntry = {
      id: `cnpj-${cnpjDigits}`,
      cnpj: cnpjDigits,
      storeName: params.storeName.trim() || 'Lojista Cadastrado',
      sellerCode: cleanCode,
      createdAt: new Date().toISOString(),
      autoAssigned: true,
    };

    const next = {
      ...current,
      cnpjPortfolio: [newEntry, ...current.cnpjPortfolio],
    };
    this.saveCatalogState(next);
    return { state: next, assigned: true };
  },

  getActiveSellerCode(): string | null {
    try {
      const code = localStorage.getItem(STORAGE_ACTIVE_SELLER_KEY);
      return code ? normalizeSellerCode(code) : null;
    } catch {
      return null;
    }
  },

  saveActiveSellerCode(code: string | null): void {
    try {
      if (code) {
        localStorage.setItem(
          STORAGE_ACTIVE_SELLER_KEY,
          normalizeSellerCode(code)
        );
      } else {
        localStorage.removeItem(STORAGE_ACTIVE_SELLER_KEY);
      }
    } catch {
      // ignore
    }
  },

  exportCatalogJson(): string {
    const state = this.getCatalogState();
    const payload: CatalogBackupPayload = {
      version: 4,
      exportedAt: new Date().toISOString(),
      departments: state.departments,
      products: state.products,
      banners: state.banners,
      settings: state.settings,
      sellers: state.sellers,
      cnpjPortfolio: state.cnpjPortfolio,
    };
    return JSON.stringify(payload, null, 2);
  },

  importCatalogJson(rawJson: string): CatalogState {
    let parsed: Partial<CatalogBackupPayload>;
    try {
      parsed = JSON.parse(rawJson) as Partial<CatalogBackupPayload>;
    } catch {
      throw new Error('O arquivo selecionado não é um JSON válido.');
    }

    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.products) ||
      !Array.isArray(parsed.departments)
    ) {
      throw new Error(
        'Estrutura de backup inválida. Certifique-se de importar um arquivo exportado por este catálogo.'
      );
    }

    const next = normalizeState({
      departments: parsed.departments,
      products: parsed.products,
      banners: Array.isArray(parsed.banners) ? parsed.banners : DEFAULT_BANNERS,
      settings: parsed.settings,
      sellers: Array.isArray(parsed.sellers) ? parsed.sellers : [],
      cnpjPortfolio: Array.isArray(parsed.cnpjPortfolio)
        ? parsed.cnpjPortfolio
        : [],
    });

    this.saveCatalogState(next);
    return next;
  },

  resetCatalogToDefault(): CatalogState {
    const defaults = normalizeState(createDefaultCatalogState());
    this.saveCatalogState(defaults);
    return defaults;
  },

  getCart(): CartItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_CART_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as CartItem[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveCart(items: CartItem[]): void {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  },

  getRetailerForm(): RetailerFormState {
    try {
      const raw = localStorage.getItem(STORAGE_RETAILER_KEY);
      if (!raw) {
        return { storeName: '', cnpj: '', city: '' };
      }
      const parsed = JSON.parse(raw) as Partial<RetailerFormState>;
      return {
        storeName: parsed.storeName || '',
        cnpj: parsed.cnpj || '',
        city: parsed.city || '',
      };
    } catch {
      return { storeName: '', cnpj: '', city: '' };
    }
  },

  saveRetailerForm(form: RetailerFormState): void {
    try {
      localStorage.setItem(STORAGE_RETAILER_KEY, JSON.stringify(form));
    } catch {
      // ignore
    }
  },

  isAdminAuthenticated(): boolean {
    try {
      return sessionStorage.getItem(STORAGE_ADMIN_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  },

  setAdminAuthenticated(authenticated: boolean): void {
    try {
      if (authenticated) {
        sessionStorage.setItem(STORAGE_ADMIN_SESSION_KEY, 'true');
      } else {
        sessionStorage.removeItem(STORAGE_ADMIN_SESSION_KEY);
      }
    } catch {
      // ignore
    }
  },
};

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(parts[1]);
  const array = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    array[i] = binary.charCodeAt(i);
  }
  return new Blob([array], { type: mime });
}

export function resizeImageFile(
  file: File,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.85,
  forceSquare = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (PNG, JPG ou WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido ou corrompido.'));
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Falha ao processar redimensionamento da imagem.'));
          return;
        }

        if (forceSquare) {
          const targetSize = maxWidth;
          canvas.width = targetSize;
          canvas.height = targetSize;

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetSize, targetSize);

          const scale = Math.min(targetSize / img.width, targetSize / img.height);
          const drawW = Math.round(img.width * scale);
          const drawH = Math.round(img.height * scale);
          const offsetX = Math.round((targetSize - drawW) / 2);
          const offsetY = Math.round((targetSize - drawH) / 2);

          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        } else {
          let { width, height } = img;
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          canvas.width = width;
          canvas.height = height;

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
        }

        const dataUrl = canvas.toDataURL('image/jpeg', quality);

        if (isSupabaseConfigured && supabase) {
          try {
            const blob = dataUrlToBlob(dataUrl);
            const fileName = `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
            const { error: uploadError } = await supabase.storage
              .from(SUPABASE_STORAGE_BUCKET)
              .upload(fileName, blob, {
                contentType: 'image/jpeg',
                cacheControl: '31536000',
                upsert: false,
              });

            if (!uploadError) {
              const { data: publicData } = supabase.storage
                .from(SUPABASE_STORAGE_BUCKET)
                .getPublicUrl(fileName);

              if (publicData?.publicUrl) {
                resolve(publicData.publicUrl);
                return;
              }
            } else {
              console.warn('Upload no Storage falhou, usando fallback local:', uploadError.message);
            }
          } catch (uploadErr) {
            console.warn('Erro ao enviar foto ao Storage, usando fallback local:', uploadErr);
          }
        }

        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
import React, { useMemo, useState } from 'react';
import {
  Check,
  ClipboardPaste,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Department, PackageType, Product, ProductBadge } from '../../types';
import { getProductBadge, getProductPackaging } from '../../utils/format';
import { resizeImageFile } from '../../services/catalogService';
import { ProductMedia } from '../ProductMedia';

interface AdminProductsTabProps {
  products: Product[];
  departments: Department[];
  onSaveProducts: (products: Product[]) => void;
}

interface ProductFormState {
  id: string;
  sku: string;
  name: string;
  department: string;
  packageType: PackageType;
  badge: ProductBadge;
  isNew: boolean;
  isPromo: boolean;
  isNatal: boolean;
  active: boolean;
  specs: string;
  dimensions: string;
  imageUrl: string;
}

const EMPTY_FORM = (defaultDept: string): ProductFormState => ({
  id: '',
  sku: '',
  name: '',
  department: defaultDept,
  packageType: 'Caixa',
  badge: 'NOVIDADE',
  isNew: true,
  isPromo: false,
  isNatal: false,
  active: true,
  specs: '',
  dimensions: '',
  imageUrl: '',
});

function extractQuickPasteMetadata(pastedText: string): {
  extractedSku: string;
  extractedName: string;
} {
  const lines = pastedText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/^[-_=*•·\s]+$/.test(line));

  let extractedSku = '';
  let extractedName = '';

  const headLines = lines.slice(0, 5);
  for (const line of headLines) {
    if (!extractedSku) {
      const explicitSkuMatch = line.match(
        /^(?:sku|c[óo]d(?:igo)?|ref(?:er[êe]ncia)?)\s*[:\-–]\s*([A-Za-z0-9._\-\/]+)/i
      );
      if (explicitSkuMatch) {
        extractedSku = explicitSkuMatch[1].toUpperCase();
        const remainder = line
          .slice(explicitSkuMatch[0].length)
          .replace(/^[\s\-–|:]+/, '')
          .trim();
        if (remainder && !extractedName) {
          extractedName = remainder;
        }
        continue;
      }

      const leadingCodeMatch = line.match(/^([A-Z]{1,4}-\d{2,6})\b(?:\s*[-–|:]\s*(.+))?$/i);
      if (leadingCodeMatch) {
        extractedSku = leadingCodeMatch[1].toUpperCase();
        if (leadingCodeMatch[2] && !extractedName) {
          extractedName = leadingCodeMatch[2].trim();
        }
        continue;
      }
    }

    if (!extractedName) {
      const isTechnicalMetaLine =
        /^(?:ean|gtin|c[óo]digo de barras|ncm|inmetro|cor|cores|validade|medidas?|dimens[õo]es|peso|composi[çc][ãa]o|material|origem|marca|embalagem)\s*[:\-–]/i.test(
          line
        );
      if (!isTechnicalMetaLine) {
        extractedName = line
          .replace(/^(?:produto|nome|descri[çc][ãa]o|t[íi]tulo)\s*[:\-–]\s*/i, '')
          .trim();
      }
    }
  }

  return { extractedSku, extractedName };
}

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({
  products,
  departments,
  onSaveProducts,
}) => {
  // Organiza departamentos em árvore (Categoria Pai -> Subcategorias) incluindo Natal, Promoções e Novidades
  const hierarchicalAssignableDepts = useMemo(() => {
    const validIds = new Set(departments.map((d) => d.id));
    const roots = departments.filter(
      (d) =>
        d.id !== 'all' &&
        (!d.parentId || !validIds.has(d.parentId) || d.parentId === d.id)
    );
    const list: Array<Department & { isSub?: boolean; parentLabel?: string }> = [];

    roots.forEach((root) => {
      list.push(root);
      const children = departments.filter((d) => d.parentId === root.id);
      children.forEach((child) => {
        list.push({ ...child, isSub: true, parentLabel: root.shortLabel });
      });
    });

    return list;
  }, [departments]);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [editingForm, setEditingForm] = useState<ProductFormState | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string>('');
  const [uploadError, setUploadError] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [pasteNotice, setPasteNotice] = useState('');

  const showSavedFeedback = (msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(''), 2000);
  };

  const getDepartmentDisplayName = (deptId: string): string => {
    const dept = departments.find((d) => d.id === deptId);
    if (!dept) return deptId;
    if (dept.parentId) {
      const parent = departments.find((d) => d.id === dept.parentId);
      if (parent) return `${parent.shortLabel} › ${dept.shortLabel}`;
    }
    return dept.shortLabel;
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (deptFilter === 'novidades') {
        if (!p.isNew && getProductBadge(p) !== 'NOVIDADE') return false;
      } else if (deptFilter === 'promocoes') {
        if (!p.isPromo && getProductBadge(p) !== 'PROMOÇÃO') return false;
      } else if (deptFilter === 'natal') {
        if (!p.isNatal && p.department !== 'natal') return false;
      } else if (deptFilter !== 'all') {
        const childIds = departments
          .filter((d) => d.parentId === deptFilter)
          .map((d) => d.id);
        if (p.department !== deptFilter && !childIds.includes(p.department)) {
          return false;
        }
      }

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, search, deptFilter, departments]);

  const handleToggleActive = (productId: string) => {
    const updated = products.map((p) =>
      p.id === productId ? { ...p, active: p.active === false } : p
    );
    onSaveProducts(updated);
    showSavedFeedback('Visibilidade atualizada');
  };

  const handleDelete = (productId: string) => {
    if (confirmDeleteId !== productId) {
      setConfirmDeleteId(productId);
      return;
    }
    const updated = products.filter((p) => p.id !== productId);
    onSaveProducts(updated);
    setConfirmDeleteId(null);
    showSavedFeedback('Produto excluído');
  };

  const openCreateModal = () => {
    setUploadError('');
    setPasteNotice('');
    setIsCreating(true);
    const defaultDept =
      hierarchicalAssignableDepts.find((d) => !d.isSystem)?.id ||
      hierarchicalAssignableDepts[0]?.id ||
      'utilidades-gerais';
    setEditingForm(EMPTY_FORM(defaultDept));
  };

  const openEditModal = (product: Product) => {
    setUploadError('');
    setPasteNotice('');
    setIsCreating(false);
    const currentBadge = getProductBadge(product);
    setEditingForm({
      id: product.id,
      sku: product.sku,
      name: product.name,
      department: product.department,
      packageType: product.packageType || 'Caixa',
      badge: currentBadge,
      isNew: Boolean(product.isNew) || currentBadge === 'NOVIDADE',
      isPromo: Boolean(product.isPromo) || currentBadge === 'PROMOÇÃO',
      isNatal: Boolean(product.isNatal) || product.department === 'natal',
      active: product.active !== false,
      specs: product.specs,
      dimensions: product.dimensions || '',
      imageUrl: product.imageUrl || '',
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingForm) return;
    setUploadError('');
    setIsUploadingImage(true);
    try {
      const dataUrl = await resizeImageFile(file, 800, 800, 0.85, true);
      setEditingForm({ ...editingForm, imageUrl: dataUrl });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Erro ao processar imagem.'
      );
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleQuickPasteSpecs = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!editingForm) return;
    const pastedText = e.clipboardData.getData('text/plain');
    if (!pastedText) return;

    e.preventDefault();
    const textarea = e.currentTarget;
    const start = textarea.selectionStart ?? editingForm.specs.length;
    const end = textarea.selectionEnd ?? editingForm.specs.length;
    const nextSpecs =
      editingForm.specs.slice(0, start) +
      pastedText +
      editingForm.specs.slice(end);

    const { extractedSku, extractedName } = extractQuickPasteMetadata(pastedText);
    const shouldFillName = !editingForm.name.trim() && Boolean(extractedName);
    const shouldFillSku = !editingForm.sku.trim() && Boolean(extractedSku);

    setEditingForm({
      ...editingForm,
      specs: nextSpecs,
      name: shouldFillName ? extractedName.toUpperCase() : editingForm.name,
      sku: shouldFillSku ? extractedSku : editingForm.sku,
    });

    if (shouldFillName || shouldFillSku) {
      const filledFields = [
        shouldFillName ? 'Nome' : null,
        shouldFillSku ? 'Código SKU' : null,
      ]
        .filter(Boolean)
        .join(' e ');
      setPasteNotice(`${filledFields} preenchido(s) automaticamente pelas primeiras linhas.`);
    } else {
      setPasteNotice('Bloco colado preservando todas as quebras de linha.');
    }
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;

    const productPayload: Product = {
      id: isCreating ? `pl-${Date.now().toString(36)}` : editingForm.id,
      sku:
        editingForm.sku.trim().toUpperCase() ||
        `PL-${Date.now().toString().slice(-4)}`,
      name: editingForm.name.trim().toUpperCase(),
      department: editingForm.department,
      packageType: editingForm.packageType,
      badge: editingForm.badge,
      isNew: editingForm.isNew || editingForm.department === 'novidades',
      isPromo: editingForm.isPromo || editingForm.department === 'promocoes',
      isNatal: editingForm.isNatal || editingForm.department === 'natal',
      active: editingForm.active,
      specs:
        editingForm.specs.trim() ||
        'Produto em embalagem fechada para revenda.',
      dimensions: editingForm.dimensions.trim() || undefined,
      imageUrl: editingForm.imageUrl.trim() || undefined,
    };

    if (!productPayload.name) return;

    if (isCreating) {
      onSaveProducts([productPayload, ...products]);
      showSavedFeedback('Novo produto adicionado');
    } else {
      onSaveProducts(
        products.map((p) => (p.id === productPayload.id ? productPayload : p))
      );
      showSavedFeedback('Produto atualizado');
    }

    setEditingForm(null);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar produto por nome ou SKU..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filtrar produtos por categoria"
            className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
          >
            <option value="all">Todas as categorias ({products.length})</option>
            {hierarchicalAssignableDepts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.isSub ? `   ↳ ${d.label}` : d.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {savedToast && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-md">
              <Check className="w-3.5 h-3.5" />
              {savedToast}
            </span>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Produto</span>
          </button>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F1F5F9] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Produto</th>
                <th className="py-3 px-3">Categoria / Subcategoria</th>
                <th className="py-3 px-3">Embalagem</th>
                <th className="py-3 px-3">Vitrines / Selos</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredProducts.map((product) => {
                const isActive = product.active !== false;
                const deptLabel = getDepartmentDisplayName(product.department);
                const badge = getProductBadge(product);
                const inNatal = Boolean(product.isNatal) || product.department === 'natal';
                const inPromo = Boolean(product.isPromo) || badge === 'PROMOÇÃO';
                const inNew = Boolean(product.isNew) || badge === 'NOVIDADE';

                return (
                  <tr
                    key={product.id}
                    className={
                      !isActive ? 'bg-slate-50/80 opacity-65' : 'hover:bg-slate-50/60'
                    }
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded border border-slate-200 bg-white p-1 shrink-0">
                          <ProductMedia
                            product={product}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-500">
                            <span>SKU {product.sku}</span>
                            {!isActive && (
                              <span className="text-rose-600 font-sans font-bold">
                                · Oculto na vitrine
                              </span>
                            )}
                          </div>
                          <p className="font-bold text-[#162A63] text-xs uppercase line-clamp-1 max-w-md">
                            {product.name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-slate-700">
                      {deptLabel}
                    </td>
                    <td className="py-3 px-3 text-xs font-mono-tabular font-semibold text-[#0B193C]">
                      {getProductPackaging(product)}
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <div className="flex flex-wrap gap-1">
                        {badge && (
                          <span className="inline-block px-2 py-0.5 rounded bg-[#0099D6]/10 text-[#162A63] font-bold text-[10px] uppercase tracking-wider">
                            {badge}
                          </span>
                        )}
                        {inNatal && (
                          <span className="inline-block px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[10px] uppercase">
                            Natal
                          </span>
                        )}
                        {inPromo && badge !== 'PROMOÇÃO' && (
                          <span className="inline-block px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px] uppercase">
                            Promoção
                          </span>
                        )}
                        {inNew && badge !== 'NOVIDADE' && (
                          <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px] uppercase">
                            Novidade
                          </span>
                        )}
                        {!badge && !inNatal && !inPromo && !inNew && (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(product.id)}
                          title={
                            isActive ? 'Ocultar da vitrine' : 'Exibir na vitrine'
                          }
                          aria-label={
                            isActive ? 'Ocultar produto' : 'Ativar produto'
                          }
                          className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                            isActive
                              ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                              : 'border-amber-300 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {isActive ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          title="Editar produto completo"
                          aria-label={`Editar ${product.name}`}
                          className="p-2 rounded-lg border border-slate-200 text-[#162A63] hover:bg-[#0099D6]/10 hover:border-[#0099D6] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product.id)}
                          title={
                            confirmDeleteId === product.id
                              ? 'Clique novamente para confirmar exclusão'
                              : 'Excluir produto'
                          }
                          className={`px-2.5 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            confirmDeleteId === product.id
                              ? 'bg-rose-600 border-rose-600 text-white'
                              : 'border-slate-200 text-rose-600 hover:bg-rose-50'
                          }`}
                        >
                          <Trash2 className="w-4 h-4" />
                          {confirmDeleteId === product.id && (
                            <span>Confirmar</span>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile & Tablet Cards */}
      <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredProducts.map((product) => {
          const isActive = product.active !== false;
          const deptLabel = getDepartmentDisplayName(product.department);
          return (
            <div
              key={product.id}
              className={`bg-white border border-slate-200 rounded-xl p-3.5 space-y-3 ${
                !isActive ? 'opacity-65 bg-slate-50' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 rounded border border-slate-200 bg-white p-1 shrink-0">
                  <ProductMedia
                    product={product}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-500">
                    <span>SKU {product.sku}</span>
                    {getProductBadge(product) && (
                      <span className="font-sans font-bold text-[#0099D6]">
                        {getProductBadge(product)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-[#162A63] uppercase leading-snug line-clamp-2">
                    {product.name}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {deptLabel} · {getProductPackaging(product)}{' '}
                    {!isActive && '· Oculto na vitrine'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleToggleActive(product.id)}
                  className="min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isActive ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                  <span>{isActive ? 'Ativo' : 'Oculto'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(product)}
                  className="flex-1 min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-semibold text-[#162A63] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(product.id)}
                  className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    confirmDeleteId === product.id
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'border-slate-200 text-rose-600'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  {confirmDeleteId === product.id && <span>Confirmar</span>}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Product Modal */}
      {editingForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={isCreating ? 'Adicionar Produto' : 'Editar Produto'}
        >
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[94vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#162A63] text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-display text-base font-bold">
                  {isCreating
                    ? 'Novo Produto no Catálogo'
                    : `Editar Produto · ${editingForm.sku}`}
                </h3>
                <p className="text-[11px] text-sky-200">
                  Cadastro padronizado com foto quadrada 800×800 px e colagem rápida
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                aria-label="Fechar formulário"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveForm}
              className="p-4 sm:p-5 space-y-5 overflow-y-auto"
            >
              {/* Seção 1 — Dados Principais e Imagem */}
              <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-[#162A63] text-white text-xs font-bold inline-flex items-center justify-center">
                      1
                    </span>
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#162A63]">
                        Dados Principais e Imagem
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Identificação, categoria ou subcategoria, vitrines especiais e foto quadrada (800×800 px)
                      </p>
                    </div>
                  </div>
                  <Layers className="w-4 h-4 text-[#0099D6]" />
                </div>

                {/* Image Upload / URL Replacement */}
                <div className="p-3 rounded-lg bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-[112px_1fr] gap-4 items-center">
                  <div className="w-28 h-28 aspect-square mx-auto sm:mx-0 rounded-lg border border-slate-200 bg-white p-1.5 flex items-center justify-center overflow-hidden">
                    {editingForm.imageUrl ? (
                      <img
                        src={editingForm.imageUrl}
                        alt="Prévia quadrada 800x800 do produto"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="text-center text-slate-400 space-y-1">
                        <ImageIcon className="w-6 h-6 mx-auto" />
                        <span className="block text-[10px] leading-tight">
                          800×800 px
                          <br />
                          Padrão
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#162A63] hover:bg-[#0B193C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {isUploadingImage
                            ? 'Enviando para o catálogo...'
                            : 'Subir / Trocar Foto (Auto 800×800 px)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                      {editingForm.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingForm({ ...editingForm, imageUrl: '' })
                          }
                          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          Remover Foto
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={
                        editingForm.imageUrl.startsWith('data:')
                          ? ''
                          : editingForm.imageUrl
                      }
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, imageUrl: e.target.value })
                      }
                      placeholder="Ou cole a URL pública da imagem..."
                      className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                    />
                    {uploadError && (
                      <p className="text-xs text-rose-600 font-medium">
                        {uploadError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Código SKU *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingForm.sku}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, sku: e.target.value })
                      }
                      placeholder="PL-1201"
                      className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nome do Produto *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingForm.name}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, name: e.target.value })
                      }
                      placeholder="EX: GARRAFA TÉRMICA INOX 1L"
                      className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Categoria / Subcategoria *
                    </label>
                    <select
                      value={editingForm.department}
                      onChange={(e) =>
                        setEditingForm({
                          ...editingForm,
                          department: e.target.value,
                        })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                    >
                      {hierarchicalAssignableDepts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.isSub ? `   ↳ ${d.label}` : d.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tipo de Embalagem *
                    </label>
                    <select
                      value={editingForm.packageType}
                      onChange={(e) =>
                        setEditingForm({
                          ...editingForm,
                          packageType: e.target.value as PackageType,
                        })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                    >
                      <option value="Caixa">Caixa (Caixa Fechada)</option>
                      <option value="Fardo">Fardo (Fardo Fechado)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Selo Opcional no Card
                    </label>
                    <select
                      value={editingForm.badge}
                      onChange={(e) => {
                        const nextBadge = e.target.value as ProductBadge;
                        setEditingForm({
                          ...editingForm,
                          badge: nextBadge,
                          isNew: nextBadge === 'NOVIDADE' ? true : editingForm.isNew,
                          isPromo: nextBadge === 'PROMOÇÃO' ? true : editingForm.isPromo,
                        });
                      }}
                      className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                    >
                      <option value="">Sem selo</option>
                      <option value="NOVIDADE">NOVIDADE</option>
                      <option value="ALTO GIRO">ALTO GIRO</option>
                      <option value="PROMOÇÃO">PROMOÇÃO</option>
                    </select>
                  </div>
                </div>

                {/* Vitrines Especiais */}
                <div className="p-3 rounded-lg bg-white border border-sky-200/80 space-y-2">
                  <div>
                    <span className="block text-xs font-bold text-[#162A63]">
                      Exibir também nas categorias especiais (mantém a categoria principal acima):
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      Marque as opções desejadas para duplicar a exibição do produto nessas vitrines
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingForm.isNatal}
                        onChange={(e) =>
                          setEditingForm({ ...editingForm, isNatal: e.target.checked })
                        }
                        className="w-4 h-4 accent-rose-600 rounded"
                      />
                      <span>.: NATAL :.</span>
                    </label>

                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingForm.isPromo}
                        onChange={(e) =>
                          setEditingForm({ ...editingForm, isPromo: e.target.checked })
                        }
                        className="w-4 h-4 accent-amber-500 rounded"
                      />
                      <span>.: PROMOÇÕES :.</span>
                    </label>

                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingForm.isNew}
                        onChange={(e) =>
                          setEditingForm({ ...editingForm, isNew: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#10B981] rounded"
                      />
                      <span>.: NOVIDADES :.</span>
                    </label>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={editingForm.active}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, active: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#10B981]"
                  />
                  Produto ativo e visível na vitrine pública
                </label>
              </section>

              {/* Seção 2 — Colagem Rápida de Informações Técnicas */}
              <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-[#10B981] text-white text-xs font-bold inline-flex items-center justify-center">
                      2
                    </span>
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#162A63]">
                        Colagem Rápida de Informações Técnicas
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Cole o bloco completo do fornecedor (Inmetro, EAN, Cor, Validade, Medidas, Peso, Composição)
                      </p>
                    </div>
                  </div>
                  <ClipboardPaste className="w-4 h-4 text-[#10B981]" />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="quick-paste-specs"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Especificações Técnicas Completas (preserva quebras de linha e divisores)
                    </label>
                    <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#0099D6]" />
                      Preenche Nome e SKU automaticamente se estiverem vazios
                    </span>
                  </div>
                  <textarea
                    id="quick-paste-specs"
                    rows={7}
                    value={editingForm.specs}
                    onPaste={handleQuickPasteSpecs}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, specs: e.target.value })
                    }
                    placeholder={`Cole aqui o texto do catálogo do fornecedor:\nSKU: PL-1201\nNome: Garrafa Térmica Inox 1L\n--------------------------------\nMaterial: Aço Inox 304\nEAN: 7891234567890\nCores: Sortidas\nMedidas: 29 cm altura`}
                    className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0099D6] font-sans whitespace-pre-wrap"
                  />
                  {pasteNotice && (
                    <p className="mt-1.5 text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" />
                      <span>{pasteNotice}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Resumo Rápido de Medidas / Capacidade (opcional)
                  </label>
                  <input
                    type="text"
                    value={editingForm.dimensions}
                    onChange={(e) =>
                      setEditingForm({
                        ...editingForm,
                        dimensions: e.target.value,
                      })
                    }
                    placeholder="Ex: 1 Litro · 29 cm altura"
                    className="w-full min-h-[40px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                  />
                </div>
              </section>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5 sticky bottom-0 bg-white pb-1">
                <button
                  type="button"
                  onClick={() => setEditingForm(null)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold cursor-pointer"
                >
                  Salvar Produto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
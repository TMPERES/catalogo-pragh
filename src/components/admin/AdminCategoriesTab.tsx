import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Edit3,
  Loader2,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Department, Product } from '../../types';
import { resizeImageFile } from '../../services/catalogService';
import { getProductBadge } from '../../utils/format';

interface AdminCategoriesTabProps {
  departments: Department[];
  products: Product[];
  onSaveDepartments: (departments: Department[]) => void;
  onSaveProducts: (products: Product[]) => void;
}

export const AdminCategoriesTab: React.FC<AdminCategoriesTabProps> = ({
  departments,
  products,
  onSaveDepartments,
  onSaveProducts,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [newShortLabel, setNewShortLabel] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editShortLabel, setEditShortLabel] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const [productSearch, setProductSearch] = useState('');
  const [productFilterMode, setProductFilterMode] = useState<'all' | 'selected'>('all');
  const [uploadingProductId, setUploadingProductId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetPhotoProductIdRef = useRef<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 2500);
  };

  const isProductInCategory = (product: Product, deptId: string): boolean => {
    if (deptId === 'all') return true;
    if (deptId === 'novidades') {
      return Boolean(product.isNew) || getProductBadge(product) === 'NOVIDADE';
    }
    if (deptId === 'promocoes') {
      return Boolean(product.isPromo) || getProductBadge(product) === 'PROMOÇÃO';
    }
    if (deptId === 'natal') {
      return Boolean(product.isNatal) || product.department === 'natal';
    }
    return product.department === deptId;
  };

  const handleToggleProductInCategory = (productId: string, deptId: string) => {
    if (deptId === 'all') return;

    const fallbackDept =
      departments.find(
        (d) =>
          d.id !== 'all' &&
          d.id !== 'novidades' &&
          d.id !== 'promocoes' &&
          d.id !== 'natal' &&
          d.id !== deptId
      )?.id || 'utilidades-gerais';

    const updated = products.map((p) => {
      if (p.id !== productId) return p;

      if (deptId === 'novidades') {
        return { ...p, isNew: !p.isNew };
      }
      if (deptId === 'promocoes') {
        return { ...p, isPromo: !p.isPromo };
      }
      if (deptId === 'natal') {
        const nextNatal = !(Boolean(p.isNatal) || p.department === 'natal');
        return {
          ...p,
          isNatal: nextNatal,
          department: !nextNatal && p.department === 'natal' ? fallbackDept : p.department,
        };
      }

      const currentlyIn = p.department === deptId;
      return {
        ...p,
        department: currentlyIn ? fallbackDept : deptId,
      };
    });

    onSaveProducts(updated);
    showFeedback('Produtos da categoria atualizados');
  };

  const triggerPhotoReplace = (productId: string) => {
    targetPhotoProductIdRef.current = productId;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const productId = targetPhotoProductIdRef.current;
    if (!file || !productId) return;

    try {
      setUploadingProductId(productId);
      const uploadedUrl = await resizeImageFile(file, 800, 800, 0.85, true);
      const updated = products.map((p) =>
        p.id === productId ? { ...p, imageUrl: uploadedUrl } : p
      );
      onSaveProducts(updated);
      showFeedback('Foto do produto substituída com sucesso');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar a imagem do produto.');
    } finally {
      setUploadingProductId(null);
      targetPhotoProductIdRef.current = null;
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = newLabel.trim().toUpperCase();
    if (!cleanLabel) return;

    const slugBase = cleanLabel
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();

    const uniqueId = departments.some((d) => d.id === slugBase)
      ? `${slugBase}-${Date.now().toString(36)}`
      : slugBase || `cat-${Date.now().toString(36)}`;

    const created: Department = {
      id: uniqueId,
      label: cleanLabel,
      shortLabel: newShortLabel.trim() || cleanLabel.replace(/[.:]/g, '').trim(),
      description:
        newDescription.trim() ||
        'Linha especial em caixa fechada selecionada pela PRAGH LOPES Distribuidora.',
    };

    onSaveDepartments([...departments, created]);
    setNewLabel('');
    setNewShortLabel('');
    setNewDescription('');
    showFeedback(`Categoria "${created.label}" criada`);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= departments.length) return;
    const copy = [...departments];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onSaveDepartments(copy);
    showFeedback('Ordem atualizada');
  };

  const startEdit = (dept: Department) => {
    setEditingId(dept.id);
    setEditLabel(dept.label);
    setEditShortLabel(dept.shortLabel);
    setEditDescription(dept.description);
    setProductSearch('');
    setProductFilterMode('all');
  };

  const saveEdit = (id: string) => {
    if (!editLabel.trim()) return;
    onSaveDepartments(
      departments.map((d) =>
        d.id === id
          ? {
              ...d,
              label: editLabel.trim().toUpperCase(),
              shortLabel: editShortLabel.trim() || editLabel.trim(),
              description: editDescription.trim() || d.description,
            }
          : d
      )
    );
    setEditingId(null);
    showFeedback('Categoria atualizada');
  };

  const handleDelete = (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    onSaveDepartments(departments.filter((d) => d.id !== id));
    setConfirmDeleteId(null);
    showFeedback('Categoria removida');
  };

  const filteredProductsForEdit = useMemo(() => {
    if (!editingId) return [];
    const term = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productFilterMode === 'selected' && !isProductInCategory(p, editingId)) {
        return false;
      }
      if (!term) return true;
      return (
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term)
      );
    });
  }, [products, editingId, productSearch, productFilterMode]);

  return (
    <div className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoFileChange}
        className="hidden"
      />

      {/* Create Seasonal / New Category Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-[#162A63] uppercase">
            Criar Nova Categoria ou Campanha Sazonal
          </h2>
          {feedback && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
              <Check className="w-3.5 h-3.5" />
              {feedback}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nome na Sidebar *
            </label>
            <input
              type="text"
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Ex: .: BLACK FRIDAY :. ou DIA DAS MÃES"
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Rótulo Curto (Pílula Mobile)
            </label>
            <input
              type="text"
              value={newShortLabel}
              onChange={(e) => setNewShortLabel(e.target.value)}
              placeholder="Ex: Black Friday"
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Descrição Curta
            </label>
            <input
              type="text"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Subtítulo exibido acima da grade"
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Categoria</span>
          </button>
        </div>
      </form>

      {/* Categories List */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {departments.map((dept, idx) => {
          const itemCount = products.filter((p) => isProductInCategory(p, dept.id)).length;
          const isEditing = editingId === dept.id;

          return (
            <div key={dept.id} className="p-3.5 sm:px-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {isEditing ? (
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Título no Menu (Desktop)
                      </label>
                      <input
                        type="text"
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-1.5 text-sm font-bold rounded-lg border border-[#0099D6]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Rótulo Curto (Mobile)
                      </label>
                      <input
                        type="text"
                        value={editShortLabel}
                        onChange={(e) => setEditShortLabel(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Descrição da Vitrine
                      </label>
                      <input
                        type="text"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg border border-slate-300"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-[#162A63]">
                        {dept.label}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-500">
                        ({itemCount} {itemCount === 1 ? 'produto' : 'produtos'})
                      </span>
                      {dept.isSystem && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#0099D6] bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                          Padrão do Sistema
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      Mobile: {dept.shortLabel} · {dept.description}
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Mover para cima"
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === departments.length - 1}
                    aria-label="Mover para baixo"
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>

                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={() => saveEdit(dept.id)}
                        className="min-h-[38px] px-3 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>Salvar Textos</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Fechar edição"
                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEdit(dept)}
                      aria-label={`Editar ${dept.label}`}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-[#162A63] hover:bg-sky-50 hover:border-[#0099D6] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar & Produtos</span>
                    </button>
                  )}

                  {!dept.isSystem && !isEditing && (
                    <button
                      type="button"
                      onClick={() => handleDelete(dept.id)}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        confirmDeleteId === dept.id
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'border-slate-200 text-rose-600 hover:bg-rose-50'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                      {confirmDeleteId === dept.id && <span>Confirmar</span>}
                    </button>
                  )}
                </div>
              </div>

              {isEditing && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <h3 className="font-display text-xs font-bold text-[#162A63] uppercase flex items-center gap-1.5">
                        <Package className="w-4 h-4 text-[#0099D6]" />
                        <span>
                          Produtos exibidos em {dept.label} ({itemCount} selecionados)
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Marque ou desmarque para exibir nesta vitrine (sem remover o item da categoria original) ou clique em "Trocar Foto".
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {dept.id !== 'all' && (
                        <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => setProductFilterMode('all')}
                            className={`px-2.5 py-1 rounded-md cursor-pointer ${
                              productFilterMode === 'all'
                                ? 'bg-[#162A63] text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Todos ({products.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setProductFilterMode('selected')}
                            className={`px-2.5 py-1 rounded-md cursor-pointer ${
                              productFilterMode === 'selected'
                                ? 'bg-[#162A63] text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Na Categoria ({itemCount})
                          </button>
                        </div>
                      )}

                      <div className="relative min-w-[200px]">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          placeholder="Buscar por nome ou SKU..."
                          className="w-full min-h-[34px] pl-8 pr-2.5 py-1 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="max-h-[360px] overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {filteredProductsForEdit.map((prod) => {
                      const checked = isProductInCategory(prod, dept.id);
                      const isUploadingThis = uploadingProductId === prod.id;

                      return (
                        <div
                          key={prod.id}
                          className={`flex items-center gap-2.5 p-2 rounded-lg border transition-colors ${
                            checked
                              ? 'bg-white border-[#0099D6] shadow-2xs'
                              : 'bg-white/70 border-slate-200 opacity-80 hover:opacity-100'
                          }`}
                        >
                          {dept.id !== 'all' && (
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleProductInCategory(prod.id, dept.id)}
                              className="w-4 h-4 accent-[#10B981] rounded cursor-pointer shrink-0"
                            />
                          )}

                          <div className="w-12 h-12 rounded-md border border-slate-200 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="w-full h-full object-contain"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-800 truncate" title={prod.name}>
                              {prod.name}
                            </p>
                            <p className="font-mono-tabular text-[10px] text-slate-500 truncate">
                              SKU: {prod.sku}
                            </p>
                            <button
                              type="button"
                              disabled={isUploadingThis}
                              onClick={() => triggerPhotoReplace(prod.id)}
                              className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#0099D6] hover:text-[#162A63] disabled:opacity-50 cursor-pointer"
                            >
                              {isUploadingThis ? (
                                <>
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  <span>Enviando...</span>
                                </>
                              ) : (
                                <>
                                  <Camera className="w-3 h-3" />
                                  <span>Trocar Foto</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {filteredProductsForEdit.length === 0 && (
                      <div className="col-span-full py-6 text-center text-xs text-slate-500">
                        Nenhum produto encontrado para o filtro atual.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  CornerDownRight,
  Edit3,
  Eye,
  EyeOff,
  FolderInput,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  ListPlus,
  Plus,
  Search,
  Sparkles,
  Square,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Department, PackageType, Product, ProductBadge } from '../../types';
import { getProductBadge } from '../../utils/format';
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
  brand: string;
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

interface BatchParsedProduct {
  tempId: string;
  sku: string;
  name: string;
  brand: string;
  department: string;
  packageType: PackageType;
  isDuplicateSku: boolean;
}

const EMPTY_FORM = (defaultDept: string): ProductFormState => ({
  id: '',
  sku: '',
  name: '',
  brand: '',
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

function normalizeCompare(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .toUpperCase();
}

function matchDepartmentByHeader(
  headerCategoryPart: string,
  departments: Department[],
  fallbackDeptId: string
): string {
  const target = normalizeCompare(headerCategoryPart);
  if (!target) return fallbackDeptId;

  const assignable = departments.filter(
    (d) =>
      d.id !== 'all' &&
      d.id !== 'novidades' &&
      d.id !== 'promocoes' &&
      d.id !== 'natal'
  );

  const exact = assignable.find(
    (d) =>
      normalizeCompare(d.label) === target ||
      normalizeCompare(d.shortLabel) === target
  );
  if (exact) return exact.id;

  const partial = assignable.find((d) => {
    const lbl = normalizeCompare(d.label);
    const sh = normalizeCompare(d.shortLabel);
    return (
      lbl.includes(target) ||
      target.includes(lbl) ||
      (sh.length >= 4 && (sh.includes(target) || target.includes(sh)))
    );
  });
  if (partial) return partial.id;

  return fallbackDeptId;
}

function parseBatchProductsList(
  rawText: string,
  departments: Department[],
  defaultDeptId: string,
  overrideBrand: string,
  lockDepartment: boolean,
  existingSkus: Set<string>
): BatchParsedProduct[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^[-_=*•·\s]+$/.test(l));

  const results: BatchParsedProduct[] = [];
  let currentBrand = overrideBrand.trim().toUpperCase();
  let currentDept = defaultDeptId;

  lines.forEach((line, idx) => {
    const refMatch = line.match(
      /(?:^|[\s\-–|(/])(?:REF\.?|SKU|C[ÓO]D(?:IGO)?\.?)\s*[:\-–]?\s*([A-Za-z0-9._\-\/]+)\s*\)?$/i
    );

    if (!refMatch) {
      const dashParts = line.split(/\s+[-–]\s+/);
      if (dashParts.length >= 2) {
        const catPart = dashParts.slice(0, -1).join(' - ').trim();
        const brandPart = dashParts[dashParts.length - 1].trim().toUpperCase();
        if (!overrideBrand.trim()) {
          currentBrand = brandPart;
        }
        if (!lockDepartment) {
          currentDept = matchDepartmentByHeader(
            catPart,
            departments,
            defaultDeptId
          );
        }
      } else {
        if (!lockDepartment) {
          const matched = matchDepartmentByHeader(line, departments, '');
          if (matched) {
            currentDept = matched;
          } else if (!overrideBrand.trim()) {
            currentBrand = line.toUpperCase();
          }
        } else if (!overrideBrand.trim()) {
          currentBrand = line.toUpperCase();
        }
      }
      return;
    }

    const extractedSku = refMatch[1].toUpperCase();
    const rawName = line
      .slice(0, refMatch.index)
      .replace(/[\s\-–|(/]+$/, '')
      .trim()
      .toUpperCase();

    if (!rawName) return;

    const detectedBrand =
      overrideBrand.trim().toUpperCase() || currentBrand;

    const packageType: PackageType = /\bFARDO\b/i.test(rawName)
      ? 'Fardo'
      : 'Caixa';

    results.push({
      tempId: `batch-${idx}-${extractedSku}`,
      sku: extractedSku,
      name: rawName,
      brand: detectedBrand,
      department: lockDepartment ? defaultDeptId : currentDept,
      packageType,
      isDuplicateSku: existingSkus.has(extractedSku),
    });
  });

  return results;
}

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
      const trailingRefMatch = line.match(
        /[\s\-–|(/](?:REF\.?|SKU|C[ÓO]D\.?)\s*[:\-–]?\s*([A-Za-z0-9._\-\/]+)\s*\)?$/i
      );
      if (trailingRefMatch) {
        extractedSku = trailingRefMatch[1].toUpperCase();
        if (!extractedName) {
          extractedName = line
            .slice(0, trailingRefMatch.index)
            .replace(/[\s\-–|(/]+$/, '')
            .trim();
        }
        continue;
      }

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

      const leadingCodeMatch = line.match(
        /^([A-Z]{1,4}-\d{2,6})\b(?:\s*[-–|:]\s*(.+))?$/i
      );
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

  // Árvore agrupada para o dropdown retrátil de categorias
  const categoryTree = useMemo(() => {
    const validIds = new Set(departments.map((d) => d.id));
    const roots = departments.filter(
      (d) =>
        d.id !== 'all' &&
        (!d.parentId || !validIds.has(d.parentId) || d.parentId === d.id)
    );

    return roots.map((root) => ({
      root,
      children: departments.filter((d) => d.parentId === root.id),
    }));
  }, [departments]);

  const defaultStandardDept = useMemo(
    () =>
      hierarchicalAssignableDepts.find((d) => !d.isSystem)?.id ||
      hierarchicalAssignableDepts[0]?.id ||
      'utilidades-gerais',
    [hierarchicalAssignableDepts]
  );

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');

  // Estados do Seletor Retrátil de Categorias
  const [isDeptDropdownOpen, setIsDeptDropdownOpen] = useState(false);
  const [deptDropdownSearch, setDeptDropdownSearch] = useState('');
  const [expandedFilterParents, setExpandedFilterParents] = useState<
    Record<string, boolean>
  >({});
  const deptDropdownRef = useRef<HTMLDivElement | null>(null);

  const [editingForm, setEditingForm] = useState<ProductFormState | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string>('');
  const [uploadError, setUploadError] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [pasteNotice, setPasteNotice] = useState('');

  // Seleção em lote para mover / gerenciar produtos existentes
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [bulkTargetDept, setBulkTargetDept] = useState<string>('');
  const [confirmBulkDelete, setConfirmBulkDelete] = useState<boolean>(false);

  // Estados do Modal de Cadastro em Lote
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchRawText, setBatchRawText] = useState('');
  const [batchDefaultDept, setBatchDefaultDept] = useState<string>('');
  const [batchLockDept, setBatchLockDept] = useState<boolean>(false);
  const [batchOverrideBrand, setBatchOverrideBrand] = useState<string>('');
  const [batchBadge, setBatchBadge] = useState<ProductBadge>('NOVIDADE');
  const [batchSkipDuplicates, setBatchSkipDuplicates] = useState<boolean>(true);
  const [batchEdits, setBatchEdits] = useState<
    Record<string, Partial<BatchParsedProduct>>
  >({});

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    if (!isDeptDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        deptDropdownRef.current &&
        !deptDropdownRef.current.contains(event.target as Node)
      ) {
        setIsDeptDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDeptDropdownOpen]);

  // Mantém a categoria pai expandida se uma subcategoria estiver selecionada
  useEffect(() => {
    if (deptFilter === 'all') return;
    const selectedObj = departments.find((d) => d.id === deptFilter);
    if (selectedObj?.parentId) {
      setExpandedFilterParents((prev) => ({
        ...prev,
        [selectedObj.parentId!]: true,
      }));
    }
  }, [deptFilter, departments]);

  const showSavedFeedback = (msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(''), 2800);
  };

  const getDepartmentDisplayName = (deptId: string): string => {
    const dept = departments.find((d) => d.id === deptId);
    if (!dept) return deptId;
    if (dept.parentId) {
      const parent = departments.find((d) => d.id === dept.parentId);
      if (parent) return `${parent.label} › ${dept.label}`;
    }
    return dept.label;
  };

  const countProductsInDept = (deptId: string): number => {
    if (deptId === 'all') return products.length;
    if (deptId === 'novidades') {
      return products.filter(
        (p) => Boolean(p.isNew) || getProductBadge(p) === 'NOVIDADE'
      ).length;
    }
    if (deptId === 'promocoes') {
      return products.filter(
        (p) => Boolean(p.isPromo) || getProductBadge(p) === 'PROMOÇÃO'
      ).length;
    }
    if (deptId === 'natal') {
      return products.filter(
        (p) => Boolean(p.isNatal) || p.department === 'natal'
      ).length;
    }
    const childIds = departments
      .filter((d) => d.parentId === deptId)
      .map((d) => d.id);
    return products.filter(
      (p) => p.department === deptId || childIds.includes(p.department)
    ).length;
  };

  const activeFilterMeta = useMemo(() => {
    if (deptFilter === 'all') return null;
    const dept = departments.find((d) => d.id === deptFilter);
    if (!dept) return null;
    const parent = dept.parentId
      ? departments.find((d) => d.id === dept.parentId)
      : undefined;
    return {
      dept,
      parent,
      count: countProductsInDept(dept.id),
    };
  }, [deptFilter, departments, products]);

  const filteredCategoryTree = useMemo(() => {
    const q = deptDropdownSearch.trim().toLowerCase();
    if (!q) return categoryTree;

    return categoryTree
      .map(({ root, children }) => {
        const rootMatches =
          root.label.toLowerCase().includes(q) ||
          root.shortLabel.toLowerCase().includes(q);
        const matchingChildren = children.filter(
          (c) =>
            c.label.toLowerCase().includes(q) ||
            c.shortLabel.toLowerCase().includes(q)
        );
        if (rootMatches) {
          return { root, children };
        }
        if (matchingChildren.length > 0) {
          return { root, children: matchingChildren, forceExpand: true };
        }
        return null;
      })
      .filter(Boolean) as Array<{
      root: Department;
      children: Department[];
      forceExpand?: boolean;
    }>;
  }, [categoryTree, deptDropdownSearch]);

  const existingSkusSet = useMemo(
    () => new Set(products.map((p) => p.sku.trim().toUpperCase())),
    [products]
  );

  const batchPreviewItems = useMemo(() => {
    const baseDept = batchDefaultDept || defaultStandardDept;
    const parsed = parseBatchProductsList(
      batchRawText,
      departments,
      baseDept,
      batchOverrideBrand,
      batchLockDept,
      existingSkusSet
    );
    return parsed.map((item) => ({
      ...item,
      ...(batchEdits[item.tempId] || {}),
    }));
  }, [
    batchRawText,
    departments,
    batchDefaultDept,
    defaultStandardDept,
    batchOverrideBrand,
    batchLockDept,
    existingSkusSet,
    batchEdits,
  ]);

  const openBatchModal = () => {
    setBatchDefaultDept(
      deptFilter !== 'all' ? deptFilter : defaultStandardDept
    );
    setBatchLockDept(deptFilter !== 'all');
    setBatchOverrideBrand('');
    setBatchRawText('');
    setBatchEdits({});
    setBatchBadge('NOVIDADE');
    setBatchSkipDuplicates(true);
    setIsBatchModalOpen(true);
  };

  const handleConfirmBatchImport = () => {
    const itemsToCreate = batchPreviewItems.filter(
      (item) => !(batchSkipDuplicates && item.isDuplicateSku)
    );
    if (itemsToCreate.length === 0) return;

    const nowBase = Date.now();
    const newProducts: Product[] = itemsToCreate.map((item, idx) => {
      const cleanBrand = item.brand.trim().toUpperCase();
      return {
        id: `pl-${(nowBase + idx).toString(36)}`,
        sku: item.sku.trim().toUpperCase(),
        name: item.name.trim().toUpperCase(),
        brand: cleanBrand || undefined,
        department: item.department,
        packageType: item.packageType,
        badge: batchBadge,
        isNew: batchBadge === 'NOVIDADE' || item.department === 'novidades',
        isPromo: batchBadge === 'PROMOÇÃO' || item.department === 'promocoes',
        isNatal: item.department === 'natal',
        active: true,
        specs: cleanBrand
          ? `Marca: ${cleanBrand}\nReferência: ${item.sku.trim().toUpperCase()}`
          : `Referência: ${item.sku.trim().toUpperCase()}`,
      };
    });

    onSaveProducts([...newProducts, ...products]);
    setIsBatchModalOpen(false);
    setBatchRawText('');
    setBatchEdits({});
    showSavedFeedback(
      `${newProducts.length} ${
        newProducts.length === 1 ? 'produto cadastrado' : 'produtos cadastrados'
      } em lote!`
    );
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
        p.sku.toLowerCase().includes(q) ||
        (p.brand && p.brand.toLowerCase().includes(q))
      );
    });
  }, [products, search, deptFilter, departments]);

  const selectedSet = useMemo(
    () => new Set(selectedProductIds),
    [selectedProductIds]
  );

  const allFilteredSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedSet.has(p.id));

  const toggleSelectProduct = (productId: string) => {
    setConfirmBulkDelete(false);
    setSelectedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleToggleSelectAllFiltered = () => {
    setConfirmBulkDelete(false);
    if (allFilteredSelected) {
      const filteredIds = new Set(filteredProducts.map((p) => p.id));
      setSelectedProductIds((prev) => prev.filter((id) => !filteredIds.has(id)));
    } else {
      const merged = new Set(selectedProductIds);
      filteredProducts.forEach((p) => merged.add(p.id));
      setSelectedProductIds(Array.from(merged));
    }
  };

  const handleBulkMoveDepartment = () => {
    if (selectedProductIds.length === 0 || !bulkTargetDept) return;
    const idsToMove = new Set(selectedProductIds);
    const updated = products.map((p) => {
      if (!idsToMove.has(p.id)) return p;
      return {
        ...p,
        department: bulkTargetDept,
        isNew: bulkTargetDept === 'novidades' ? true : p.isNew,
        isPromo: bulkTargetDept === 'promocoes' ? true : p.isPromo,
        isNatal: bulkTargetDept === 'natal' ? true : p.isNatal,
      };
    });

    onSaveProducts(updated);
    const movedCount = selectedProductIds.length;
    const destName = getDepartmentDisplayName(bulkTargetDept);
    setSelectedProductIds([]);
    setConfirmBulkDelete(false);
    showSavedFeedback(
      `${movedCount} ${
        movedCount === 1 ? 'produto movido' : 'produtos movidos'
      } para ${destName}!`
    );
  };

  const handleBulkSetActive = (nextActive: boolean) => {
    if (selectedProductIds.length === 0) return;
    const ids = new Set(selectedProductIds);
    const updated = products.map((p) =>
      ids.has(p.id) ? { ...p, active: nextActive } : p
    );
    onSaveProducts(updated);
    const count = selectedProductIds.length;
    setSelectedProductIds([]);
    showSavedFeedback(
      `${count} ${
        count === 1 ? 'produto atualizado' : 'produtos atualizados'
      } (${nextActive ? 'ativos' : 'ocultos'}).`
    );
  };

  const handleBulkDelete = () => {
    if (selectedProductIds.length === 0) return;
    if (!confirmBulkDelete) {
      setConfirmBulkDelete(true);
      return;
    }
    const ids = new Set(selectedProductIds);
    const updated = products.filter((p) => !ids.has(p.id));
    onSaveProducts(updated);
    const count = selectedProductIds.length;
    setSelectedProductIds([]);
    setConfirmBulkDelete(false);
    showSavedFeedback(
      `${count} ${count === 1 ? 'produto excluído' : 'produtos excluídos'}.`
    );
  };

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
    setSelectedProductIds((prev) => prev.filter((id) => id !== productId));
    setConfirmDeleteId(null);
    showSavedFeedback('Produto excluído');
  };

  const openCreateModal = () => {
    setUploadError('');
    setPasteNotice('');
    setIsCreating(true);
    setEditingForm(
      EMPTY_FORM(deptFilter !== 'all' ? deptFilter : defaultStandardDept)
    );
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
      brand: product.brand || '',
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
        shouldFillSku ? 'REF / SKU' : null,
      ]
        .filter(Boolean)
        .join(' e ');
      setPasteNotice(
        `${filledFields} preenchido(s) automaticamente pelas primeiras linhas.`
      );
    } else {
      setPasteNotice('Bloco colado preservando todas as quebras de linha.');
    }
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;

    const cleanBrand = editingForm.brand.trim().toUpperCase();

    const productPayload: Product = {
      id: isCreating ? `pl-${Date.now().toString(36)}` : editingForm.id,
      sku:
        editingForm.sku.trim().toUpperCase() ||
        `PL-${Date.now().toString().slice(-4)}`,
      name: editingForm.name.trim().toUpperCase(),
      brand: cleanBrand || undefined,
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

  const validBatchCount = batchPreviewItems.filter(
    (item) => !(batchSkipDuplicates && item.isDuplicateSku)
  ).length;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome, marca ou REF / SKU..."
                className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
              />
            </div>

            {/* Seletor Retrátil de Categorias e Subcategorias */}
            <div ref={deptDropdownRef} className="relative min-w-[270px] sm:max-w-sm">
              <button
                type="button"
                onClick={() => setIsDeptDropdownOpen((prev) => !prev)}
                aria-expanded={isDeptDropdownOpen}
                aria-label="Filtrar produtos por categoria"
                className={`w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  deptFilter !== 'all'
                    ? 'bg-[#162A63] border-[#0099D6] text-white font-bold shadow-xs ring-2 ring-[#0099D6]/25'
                    : 'bg-white border-slate-300 text-slate-700 hover:border-[#0099D6]'
                }`}
              >
                <span className="truncate text-left flex items-center gap-2">
                  <FolderOpen
                    className={`w-4 h-4 shrink-0 ${
                      deptFilter !== 'all' ? 'text-[#FACC15]' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">
                    {deptFilter === 'all'
                      ? `Todas as categorias (${products.length})`
                      : `${getDepartmentDisplayName(deptFilter)} (${filteredProducts.length})`}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    isDeptDropdownOpen ? 'rotate-180' : ''
                  } ${deptFilter !== 'all' ? 'text-sky-200' : 'text-slate-500'}`}
                />
              </button>

              {isDeptDropdownOpen && (
                <div className="absolute left-0 mt-1.5 w-full sm:w-[360px] bg-white border border-slate-300 rounded-xl shadow-2xl z-40 overflow-hidden">
                  {/* Busca interna no dropdown */}
                  <div className="p-2.5 bg-slate-50 border-b border-slate-200 space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={deptDropdownSearch}
                        onChange={(e) => setDeptDropdownSearch(e.target.value)}
                        placeholder="Filtrar categoria ou subcategoria..."
                        autoFocus
                        className="w-full min-h-[34px] pl-8 pr-7 py-1 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                      />
                      {deptDropdownSearch && (
                        <button
                          type="button"
                          onClick={() => setDeptDropdownSearch('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] px-0.5">
                      <span className="text-slate-500 font-medium">
                        Toque na seta para expandir subcategorias
                      </span>
                      <div className="flex items-center gap-2 font-bold text-[#0099D6]">
                        <button
                          type="button"
                          onClick={() => {
                            const allOpen: Record<string, boolean> = {};
                            categoryTree.forEach(({ root, children }) => {
                              if (children.length > 0) allOpen[root.id] = true;
                            });
                            setExpandedFilterParents(allOpen);
                          }}
                          className="hover:underline cursor-pointer"
                        >
                          Abrir todas
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => setExpandedFilterParents({})}
                          className="hover:underline cursor-pointer"
                        >
                          Recolher
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Lista Retrátil */}
                  <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
                    {/* Opção Todas as Categorias */}
                    <button
                      type="button"
                      onClick={() => {
                        setDeptFilter('all');
                        setIsDeptDropdownOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        deptFilter === 'all'
                          ? 'bg-[#162A63] text-white font-bold'
                          : 'text-slate-700 hover:bg-slate-50 font-semibold'
                      }`}
                    >
                      <span>Todas as categorias ({products.length})</span>
                      {deptFilter === 'all' && (
                        <Check className="w-4 h-4 text-[#FACC15]" />
                      )}
                    </button>

{filteredCategoryTree.map((item) => {
  const { root, children } = item;
  const forceExpand = 'forceExpand' in item ? Boolean(item.forceExpand) : false;
                      const hasChildren = children.length > 0;
                      const isRootSelected = deptFilter === root.id;
                      const hasSelectedChild = children.some(
                        (c) => c.id === deptFilter
                      );
                      const isExpanded =
                        Boolean(expandedFilterParents[root.id]) ||
                        Boolean(forceExpand) ||
                        hasSelectedChild;
                      const rootCount = countProductsInDept(root.id);

                      return (
                        <div key={root.id} className="bg-white">
                          <div
                            className={`flex items-stretch transition-colors ${
                              isRootSelected
                                ? 'bg-[#0099D6] text-white font-bold'
                                : hasSelectedChild
                                ? 'bg-sky-50/90 text-[#162A63] font-bold'
                                : 'text-slate-800 hover:bg-slate-50'
                            }`}
                          >
                            {/* Botão de expandir/recolher subcategorias */}
                            {hasChildren ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedFilterParents((prev) => ({
                                    ...prev,
                                    [root.id]: !prev[root.id],
                                  }));
                                }}
                                aria-label={
                                  isExpanded
                                    ? `Recolher ${root.label}`
                                    : `Expandir ${root.label}`
                                }
                                className={`px-2.5 flex items-center justify-center border-r cursor-pointer ${
                                  isRootSelected
                                    ? 'border-white/20 hover:bg-white/15 text-white'
                                    : 'border-slate-100 hover:bg-slate-200/70 text-[#162A63]'
                                }`}
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4" />
                                ) : (
                                  <ChevronRight className="w-4 h-4" />
                                )}
                              </button>
                            ) : (
                              <span className="w-3 shrink-0" />
                            )}

                            {/* Selecionar a Categoria Pai */}
                            <button
                              type="button"
                              onClick={() => {
                                setDeptFilter(root.id);
                                setIsDeptDropdownOpen(false);
                              }}
                              className="flex-1 py-2.5 px-2.5 text-left text-xs flex items-center justify-between gap-2 min-w-0 cursor-pointer"
                            >
                              <span className="truncate font-bold">
                                {root.label}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {hasChildren && (
                                  <span
                                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                                      isRootSelected
                                        ? 'bg-white/20 text-white'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {children.length} sub
                                  </span>
                                )}
                                <span
                                  className={`font-mono-tabular text-[11px] ${
                                    isRootSelected
                                      ? 'text-white'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  ({rootCount})
                                </span>
                                {isRootSelected && (
                                  <Check className="w-3.5 h-3.5 text-white" />
                                )}
                              </div>
                            </button>
                          </div>

                          {/* Subcategorias expandidas */}
                          {hasChildren && isExpanded && (
                            <div className="bg-slate-50/90 border-t border-slate-100 divide-y divide-slate-100">
                              {children.map((sub) => {
                                const isSubSelected = deptFilter === sub.id;
                                const subCount = countProductsInDept(sub.id);
                                return (
                                  <button
                                    key={sub.id}
                                    type="button"
                                    onClick={() => {
                                      setDeptFilter(sub.id);
                                      setIsDeptDropdownOpen(false);
                                    }}
                                    className={`w-full py-2 pl-7 pr-3 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                      isSubSelected
                                        ? 'bg-[#0099D6] text-white font-bold border-l-4 border-l-[#0B193C]'
                                        : 'text-slate-700 hover:bg-sky-50 hover:text-[#162A63]'
                                    }`}
                                  >
                                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                                      <CornerDownRight
                                        className={`w-3.5 h-3.5 shrink-0 ${
                                          isSubSelected
                                            ? 'text-white'
                                            : 'text-[#0099D6]'
                                        }`}
                                      />
                                      <span className="truncate">{sub.label}</span>
                                    </span>
                                    <span className="flex items-center gap-1.5 shrink-0">
                                      <span
                                        className={`font-mono-tabular text-[11px] ${
                                          isSubSelected
                                            ? 'text-white'
                                            : 'text-slate-400'
                                        }`}
                                      >
                                        ({subCount})
                                      </span>
                                      {isSubSelected && (
                                        <Check className="w-3.5 h-3.5 text-white" />
                                      )}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {filteredCategoryTree.length === 0 && (
                      <div className="py-6 text-center text-xs text-slate-400">
                        Nenhuma categoria encontrada.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {savedToast && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-md">
                <Check className="w-3.5 h-3.5" />
                {savedToast}
              </span>
            )}

            <button
              type="button"
              onClick={openBatchModal}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#162A63] hover:bg-[#0B193C] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ListPlus className="w-4 h-4 text-[#FACC15]" />
              <span>Cadastrar em Lote</span>
            </button>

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

        {/* Faixa de Destaque da Categoria em Trabalho */}
        {activeFilterMeta && (
          <div className="rounded-lg bg-gradient-to-r from-[#0B193C] to-[#162A63] text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 border border-[#0099D6]/40">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-[#FACC15] text-[#0B193C] font-extrabold text-[10px] uppercase tracking-wider">
                Trabalhando em
              </span>
              {activeFilterMeta.parent && (
                <>
                  <button
                    type="button"
                    onClick={() => setDeptFilter(activeFilterMeta.parent!.id)}
                    className="font-semibold text-sky-200 hover:text-white hover:underline cursor-pointer"
                  >
                    {activeFilterMeta.parent.label}
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-sky-300" />
                </>
              )}
              <span className="font-display font-bold text-sm text-white">
                {activeFilterMeta.dept.label}
              </span>
              <span className="font-mono-tabular text-[11px] text-sky-200">
                ({filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'produto' : 'produtos'})
              </span>
            </div>

            <button
              type="button"
              onClick={() => setDeptFilter('all')}
              className="px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Mostrar Todas</span>
            </button>
          </div>
        )}

        {/* Barra de Seleção Rápida */}
        {filteredProducts.length > 0 && (
          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={handleToggleSelectAllFiltered}
              className="inline-flex items-center gap-2 font-bold text-[#162A63] hover:text-[#0099D6] py-1 cursor-pointer"
            >
              {allFilteredSelected ? (
                <CheckSquare className="w-4 h-4 text-[#0099D6]" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>
                {allFilteredSelected
                  ? `Desmarcar todos (${filteredProducts.length})`
                  : `Selecionar todos os ${filteredProducts.length} produtos exibidos`}
              </span>
            </button>

            {selectedProductIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedProductIds([]);
                  setConfirmBulkDelete(false);
                }}
                className="text-slate-500 hover:text-rose-600 font-semibold cursor-pointer"
              >
                Limpar seleção ({selectedProductIds.length})
              </button>
            )}
          </div>
        )}
      </div>

      {/* Barra Flutuante / Fixa de Ações em Lote */}
      {selectedProductIds.length > 0 && (
        <div className="sticky top-2 z-30 bg-[#0B193C] text-white border border-[#0099D6] rounded-xl p-3.5 sm:px-5 shadow-xl flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-md bg-[#0099D6] text-white font-mono-tabular text-xs font-extrabold">
              {selectedProductIds.length}{' '}
              {selectedProductIds.length === 1 ? 'selecionado' : 'selecionados'}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-sky-100">
              Escolha a categoria de destino para mover em lote:
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkTargetDept}
              onChange={(e) => setBulkTargetDept(e.target.value)}
              aria-label="Categoria de destino para mover em lote"
              className="min-h-[40px] px-3 py-1.5 text-xs font-bold rounded-lg border border-sky-400/50 bg-white text-[#0B193C] focus:outline-none focus:ring-2 focus:ring-[#FACC15] max-w-xs"
            >
              <option value="">Selecione a categoria correta...</option>
              {hierarchicalAssignableDepts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.isSub ? `   ↳ ${d.label}` : d.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!bulkTargetDept}
              onClick={handleBulkMoveDepartment}
              className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <FolderInput className="w-4 h-4" />
              <span>Mover para Categoria</span>
            </button>

            <div className="h-6 w-px bg-white/15 hidden sm:block mx-0.5" />

            <button
              type="button"
              onClick={() => handleBulkSetActive(true)}
              title="Ativar selecionados na vitrine"
              className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Ativar</span>
            </button>

            <button
              type="button"
              onClick={() => handleBulkSetActive(false)}
              title="Ocultar selecionados da vitrine"
              className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Ocultar</span>
            </button>

            <button
              type="button"
              onClick={handleBulkDelete}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                confirmBulkDelete
                  ? 'bg-rose-600 text-white'
                  : 'bg-rose-500/20 hover:bg-rose-600 text-rose-200 hover:text-white'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>
                {confirmBulkDelete ? 'Confirmar Exclusão' : 'Excluir'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Desktop Table */}
      <div className="hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F1F5F9] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={handleToggleSelectAllFiltered}
                    aria-label="Selecionar todos os produtos da lista"
                    className="w-4 h-4 accent-[#0099D6] rounded cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3">Produto</th>
                <th className="py-3 px-3">Marca</th>
                <th className="py-3 px-3">Categoria / Subcategoria</th>
                <th className="py-3 px-3">Vitrines / Selos</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredProducts.map((product) => {
                const isActive = product.active !== false;
                const isSelected = selectedSet.has(product.id);
                const deptLabel = getDepartmentDisplayName(product.department);
                const badge = getProductBadge(product);
                const inNatal = Boolean(product.isNatal) || product.department === 'natal';
                const inPromo = Boolean(product.isPromo) || badge === 'PROMOÇÃO';
                const inNew = Boolean(product.isNew) || badge === 'NOVIDADE';

                return (
                  <tr
                    key={product.id}
                    className={
                      isSelected
                        ? 'bg-sky-50/80'
                        : !isActive
                        ? 'bg-slate-50/80 opacity-65'
                        : 'hover:bg-slate-50/60'
                    }
                  >
                    <td className="py-3 pl-4 pr-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectProduct(product.id)}
                        aria-label={`Selecionar ${product.name}`}
                        className="w-4 h-4 accent-[#0099D6] rounded cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded border border-slate-200 bg-white p-1 shrink-0">
                          <ProductMedia
                            product={product}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-500">
                            <span>REF. {product.sku}</span>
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
                    <td className="py-3 px-3 text-xs">
                      {product.brand ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[#0B193C] font-bold text-[11px] uppercase">
                          {product.brand}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-slate-700">
                      <button
                        type="button"
                        onClick={() => setDeptFilter(product.department)}
                        title="Filtrar por esta categoria"
                        className="text-left hover:text-[#0099D6] hover:underline cursor-pointer"
                      >
                        {deptLabel}
                      </button>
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
          const isSelected = selectedSet.has(product.id);
          const deptLabel = getDepartmentDisplayName(product.department);
          return (
            <div
              key={product.id}
              className={`border rounded-xl p-3.5 space-y-3 transition-colors ${
                isSelected
                  ? 'bg-sky-50/80 border-[#0099D6]'
                  : !isActive
                  ? 'opacity-65 bg-slate-50 border-slate-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleSelectProduct(product.id)}
                  aria-label={`Selecionar ${product.name}`}
                  className="w-4 h-4 mt-1 accent-[#0099D6] rounded cursor-pointer shrink-0"
                />
                <div className="w-14 h-14 rounded border border-slate-200 bg-white p-1 shrink-0">
                  <ProductMedia
                    product={product}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-500">
                    <span>
                      REF. {product.sku}
                      {product.brand ? ` · ${product.brand}` : ''}
                    </span>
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
                    {deptLabel} {!isActive && '· Oculto na vitrine'}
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

      {/* Batch Import Products Modal */}
      {isBatchModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Cadastrar Produtos em Lote"
        >
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-5xl w-full max-h-[94vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#0B193C] to-[#162A63] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <ListPlus className="w-5 h-5 text-[#FACC15]" />
                <div>
                  <h3 className="font-display text-base font-bold">
                    Cadastrar Marca, Produtos e REF. em Lote
                  </h3>
                  <p className="text-[11px] text-sky-200">
                    Cole a lista com cabeçalho (CATEGORIA - MARCA) e linhas terminando em - REF. XXX
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                aria-label="Fechar cadastro em lote"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Categoria Padrão / Destino
                  </label>
                  <select
                    value={batchDefaultDept}
                    onChange={(e) => {
                      setBatchDefaultDept(e.target.value);
                      setBatchEdits({});
                    }}
                    className="w-full min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                  >
                    {hierarchicalAssignableDepts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.isSub ? `   ↳ ${d.label}` : d.label}
                      </option>
                    ))}
                  </select>
                  <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={batchLockDept}
                      onChange={(e) => {
                        setBatchLockDept(e.target.checked);
                        setBatchEdits({});
                      }}
                      className="w-3.5 h-3.5 accent-[#0099D6]"
                    />
                    <span>Forçar esta categoria em todos</span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Marca Fixa (opcional)
                  </label>
                  <input
                    type="text"
                    value={batchOverrideBrand}
                    onChange={(e) => {
                      setBatchOverrideBrand(e.target.value);
                      setBatchEdits({});
                    }}
                    placeholder="Vazio = lê do cabeçalho"
                    className="w-full min-h-[40px] px-3 py-1.5 text-xs uppercase rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                  />
                  <span className="block text-[10px] text-slate-500 mt-1">
                    Ex: RAYOVAC (se vazio, extrai de "CATEGORIA - MARCA")
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Selo Inicial nos Cards
                  </label>
                  <select
                    value={batchBadge}
                    onChange={(e) =>
                      setBatchBadge(e.target.value as ProductBadge)
                    }
                    className="w-full min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                  >
                    <option value="">Sem selo</option>
                    <option value="NOVIDADE">NOVIDADE</option>
                    <option value="ALTO GIRO">ALTO GIRO</option>
                    <option value="PROMOÇÃO">PROMOÇÃO</option>
                  </select>
                </div>

                <div className="flex flex-col justify-between">
                  <span className="block text-xs font-bold text-slate-700 mb-1">
                    Controle de Duplicados
                  </span>
                  <label className="inline-flex items-start gap-2 text-xs text-slate-700 cursor-pointer bg-white border border-slate-200 rounded-lg p-2">
                    <input
                      type="checkbox"
                      checked={batchSkipDuplicates}
                      onChange={(e) => setBatchSkipDuplicates(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-[#10B981]"
                    />
                    <span>Ignorar automaticamente REF. já existentes</span>
                  </label>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="batch-products-textarea"
                    className="text-xs font-bold text-[#162A63]"
                  >
                    Cole sua lista abaixo:
                  </label>
                  <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#0099D6]" />
                    Aceita múltiplos grupos (CATEGORIA - MARCA) no mesmo texto
                  </span>
                </div>
                <textarea
                  id="batch-products-textarea"
                  rows={6}
                  value={batchRawText}
                  onChange={(e) => {
                    setBatchRawText(e.target.value);
                    setBatchEdits({});
                  }}
                  placeholder={`PILHAS E BATERIAS - RAYOVAC\nPILHA COMUM ZINCO AA PEQUENA 1,5V RAYOVAC AS AMARELINHAS - CARTELA C/ 2 UNIDADES - REF. 558\nPILHA ALCALINA AAA PALITO 1,5V RAYOVAC - CARTELA C/ 4 UNIDADES - REF. 824`}
                  className="w-full p-3 text-xs font-mono leading-relaxed rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#162A63]">
                    Prévia dos Itens Identificados ({batchPreviewItems.length})
                  </h4>
                  {batchPreviewItems.some((i) => i.isDuplicateSku) && (
                    <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                      Itens em amarelo já possuem a mesma REF. no catálogo
                    </span>
                  )}
                </div>

                {batchPreviewItems.length === 0 ? (
                  <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 text-xs text-slate-500">
                    Cole a lista acima para visualizar a separação automática de <strong>Marca</strong>, <strong>Produto</strong>, <strong>REF.</strong> e <strong>Categoria</strong>.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[280px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-[#F1F5F9] border-b border-slate-200 text-[10px] font-bold uppercase text-slate-600 sticky top-0">
                        <tr>
                          <th className="py-2 px-3 w-28">REF. / SKU</th>
                          <th className="py-2 px-3 w-36">Marca</th>
                          <th className="py-2 px-3">Nome do Produto</th>
                          <th className="py-2 px-3 w-48">Categoria</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {batchPreviewItems.map((item) => {
                          const willSkip =
                            batchSkipDuplicates && item.isDuplicateSku;
                          return (
                            <tr
                              key={item.tempId}
                              className={
                                item.isDuplicateSku
                                  ? 'bg-amber-50/70'
                                  : 'bg-white'
                              }
                            >
                              <td className="py-1.5 px-3">
                                <input
                                  type="text"
                                  value={item.sku}
                                  onChange={(e) =>
                                    setBatchEdits((prev) => ({
                                      ...prev,
                                      [item.tempId]: {
                                        ...(prev[item.tempId] || {}),
                                        sku: e.target.value.toUpperCase(),
                                      },
                                    }))
                                  }
                                  className="w-full px-2 py-1 font-mono-tabular font-bold text-[#0B193C] border border-slate-200 rounded bg-white"
                                />
                                {willSkip && (
                                  <span className="block text-[9px] font-bold text-amber-700 mt-0.5">
                                    Já existe (ignorado)
                                  </span>
                                )}
                              </td>
                              <td className="py-1.5 px-3">
                                <input
                                  type="text"
                                  value={item.brand}
                                  placeholder="Sem marca"
                                  onChange={(e) =>
                                    setBatchEdits((prev) => ({
                                      ...prev,
                                      [item.tempId]: {
                                        ...(prev[item.tempId] || {}),
                                        brand: e.target.value.toUpperCase(),
                                      },
                                    }))
                                  }
                                  className="w-full px-2 py-1 font-semibold uppercase text-slate-800 border border-slate-200 rounded bg-white"
                                />
                              </td>
                              <td className="py-1.5 px-3">
                                <input
                                  type="text"
                                  value={item.name}
                                  onChange={(e) =>
                                    setBatchEdits((prev) => ({
                                      ...prev,
                                      [item.tempId]: {
                                        ...(prev[item.tempId] || {}),
                                        name: e.target.value.toUpperCase(),
                                      },
                                    }))
                                  }
                                  className="w-full px-2 py-1 font-bold uppercase text-[#162A63] border border-slate-200 rounded bg-white"
                                />
                              </td>
                              <td className="py-1.5 px-3">
                                <select
                                  value={item.department}
                                  onChange={(e) =>
                                    setBatchEdits((prev) => ({
                                      ...prev,
                                      [item.tempId]: {
                                        ...(prev[item.tempId] || {}),
                                        department: e.target.value,
                                      },
                                    }))
                                  }
                                  className="w-full px-2 py-1 text-[11px] font-semibold border border-slate-200 rounded bg-white"
                                >
                                  {hierarchicalAssignableDepts.map((d) => (
                                    <option key={d.id} value={d.id}>
                                      {d.isSub ? `↳ ${d.label}` : d.label}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-500">
                {validBatchCount > 0
                  ? `${validBatchCount} ${
                      validBatchCount === 1
                        ? 'produto pronto para cadastrar'
                        : 'produtos prontos para cadastrar'
                    }`
                  : 'Nenhum produto novo para cadastrar'}
              </span>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsBatchModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={validBatchCount === 0}
                  onClick={handleConfirmBatchImport}
                  className="min-h-[42px] px-5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-45 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    Cadastrar{' '}
                    {validBatchCount > 0 ? `(${validBatchCount} itens)` : 'em Lote'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Single Product Modal */}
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
                    : `Editar Produto · REF. ${editingForm.sku}`}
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
                        Identificação, marca, categoria ou subcategoria e foto quadrada (800×800 px)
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

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      REF. / Código SKU *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingForm.sku}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, sku: e.target.value })
                      }
                      placeholder="558"
                      className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      <span className="inline-flex items-center gap-1">
                        <Tag className="w-3 h-3 text-[#0099D6]" />
                        Marca
                      </span>
                    </label>
                    <input
                      type="text"
                      value={editingForm.brand}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, brand: e.target.value })
                      }
                      placeholder="EX: RAYOVAC"
                      className="w-full min-h-[42px] px-3 py-2 text-sm uppercase rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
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
                      placeholder="EX: PILHA COMUM ZINCO AA PEQUENA 1,5V"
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
                      <option value="Caixa">Caixa</option>
                      <option value="Fardo">Fardo</option>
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
                      Preenche Nome e REF. automaticamente se estiverem vazios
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
                    placeholder={`Cole aqui o texto do catálogo do fornecedor:\nPILHA COMUM ZINCO AA PEQUENA 1,5V RAYOVAC - CARTELA C/ 2 UNIDADES - REF. 558\n--------------------------------\nMarca: RAYOVAC\nEAN: 7891234567890`}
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
                    placeholder="Ex: Cartela c/ 2 unidades · 1,5V"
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
import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownAZ,
  ArrowUp,
  Camera,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  CornerDownRight,
  Edit3,
  FolderPlus,
  Layers,
  ListPlus,
  Loader2,
  Package,
  Plus,
  Search,
  Sparkles,
  Square,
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

const PINNED_TOP_IDS = new Set(['all', 'promocoes', 'natal', 'novidades']);

const PRESET_DEPARTMENTS_LIST = [
  'AUTOMOTIVOS',
  'BRASIL',
  'BRINQUEDOS E JOGOS',
  'CAPAS E GUARDA-CHUVA',
  'CELULARES E INFORMÁTICA',
  'COMEMORATIVOS E SAZONAL',
  'CONFECÇÃO',
  'DECORAÇÃO/ORGANIZAÇÃO',
  'DIDÁTICOS/EDUCATIVOS',
  'DIVERSOS',
  'ELETRICOS/ELETRÔNICOS',
  'FERRAMENTAS/FERRAGENS',
  'FITNESS E FISIO',
  'HIGIENE E BELEZA',
  'JARDIM / CAÇA E PESCA',
  'LINHA BEBE',
  'MELAMINA',
  'MOCHILAS E ACESSÓRIOS',
  'PAPELARIA',
  'PET SHOP',
  'UD - ART. LIMPEZA',
  'UD - COPA/COZINHA',
  'UD - INOX',
  'UD - MADEIRA',
  'UD - PORCELANA',
  'UD - TÉRMICOS',
  'UD - VIDROS',
  'VERÃO INFLÁVEIS E PRAIA',
].join('\n');

interface ParsedBatchItem {
  label: string;
  isSub: boolean;
  parentLabel?: string;
}

function normalizeKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .toUpperCase();
}

function hasHighlightDecoration(label: string): boolean {
  return /^\.:\s*.+\s*:\.$/.test(label.trim());
}

function stripHighlightDecoration(label: string): string {
  return label
    .trim()
    .replace(/^\.:\s*/, '')
    .replace(/\s*:\.$/, '')
    .trim();
}

function toggleHighlightDecoration(label: string): string {
  const trimmed = label.trim().toUpperCase();
  if (!trimmed) return '';
  if (hasHighlightDecoration(trimmed)) {
    return stripHighlightDecoration(trimmed);
  }
  const core = stripHighlightDecoration(trimmed);
  return core ? `.: ${core} :.` : '';
}

function isTopHighlightedDept(dept: Department): boolean {
  return (
    dept.id === 'all' ||
    PINNED_TOP_IDS.has(dept.id) ||
    hasHighlightDecoration(dept.label)
  );
}

function organizeTopHighlights(
  list: Department[],
  options?: { sortRegularAlpha?: boolean; sortChildrenAlpha?: boolean }
): Department[] {
  const validIds = new Set(list.map((d) => d.id));
  const isRoot = (d: Department) =>
    !d.parentId || !validIds.has(d.parentId) || d.parentId === d.id;

  const compareAlpha = (a: Department, b: Department) =>
    normalizeKey(a.label).localeCompare(normalizeKey(b.label), 'pt-BR', {
      sensitivity: 'base',
    });

  const allRoot = list.find((d) => d.id === 'all');
  const highlightedRoots = list.filter(
    (d) => isRoot(d) && d.id !== 'all' && isTopHighlightedDept(d)
  );
  const regularRoots = list.filter(
    (d) => isRoot(d) && d.id !== 'all' && !isTopHighlightedDept(d)
  );

  if (options?.sortRegularAlpha) {
    regularRoots.sort(compareAlpha);
  }

  const orderedRoots = [
    ...(allRoot ? [allRoot] : []),
    ...highlightedRoots,
    ...regularRoots,
  ];

  const result: Department[] = [];
  orderedRoots.forEach((root) => {
    result.push(root);
    const children = list.filter(
      (d) => d.parentId === root.id && d.id !== root.id
    );
    if (options?.sortChildrenAlpha) {
      children.sort(compareAlpha);
    }
    result.push(...children);
  });

  return result;
}

function buildSlug(label: string, existingIds: Set<string>): string {
  const base = label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();

  let candidate = base || `cat-${Date.now().toString(36)}`;
  let counter = 2;
  while (existingIds.has(candidate)) {
    candidate = `${base || 'cat'}-${counter}`;
    counter += 1;
  }
  existingIds.add(candidate);
  return candidate;
}

function formatShortLabel(upperLabel: string): string {
  const cleaned = upperLabel.replace(/[.:]/g, '').trim();
  const withoutUd = cleaned.replace(/^UD\s*[-–]\s*/i, '');
  return withoutUd
    .toLowerCase()
    .replace(/(?:^|\s|\/|-)\S/g, (char) => char.toUpperCase());
}

function parseBatchCategoriesText(rawText: string): ParsedBatchItem[] {
  const lines = rawText.split(/\r?\n/);
  const parsed: ParsedBatchItem[] = [];
  let currentRootLabel = '';

  for (const rawLine of lines) {
    if (!rawLine.trim()) continue;

    const hasIndent = /^(?: {2,}|\t)/.test(rawLine);
    const trimmed = rawLine.trim();
    const hasSubPrefix = /^(?:>|↳|-|\*|•)\s*/.test(trimmed);
    const isSub = (hasIndent || hasSubPrefix) && Boolean(currentRootLabel);

    const cleanName = trimmed
      .replace(/^(?:>|↳|-|\*|•)+\s*/, '')
      .trim()
      .toUpperCase();

    if (!cleanName) continue;

    if (isSub) {
      parsed.push({
        label: cleanName,
        isSub: true,
        parentLabel: currentRootLabel,
      });
    } else {
      currentRootLabel = cleanName;
      parsed.push({
        label: cleanName,
        isSub: false,
      });
    }
  }

  return parsed;
}

export const AdminCategoriesTab: React.FC<AdminCategoriesTabProps> = ({
  departments,
  products,
  onSaveDepartments,
  onSaveProducts,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [newIsHighlighted, setNewIsHighlighted] = useState(false);
  const [newShortLabel, setNewShortLabel] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newParentId, setNewParentId] = useState<string>('');

  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [batchText, setBatchText] = useState('');

  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({});
  const [selectedDeptIds, setSelectedDeptIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editShortLabel, setEditShortLabel] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editParentId, setEditParentId] = useState<string>('');

  const [productSearch, setProductSearch] = useState('');
  const [productFilterMode, setProductFilterMode] = useState<'all' | 'selected'>('all');
  const [uploadingProductId, setUploadingProductId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetPhotoProductIdRef = useRef<string | null>(null);
  const createInputRef = useRef<HTMLInputElement | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 3400);
  };

  const parentCandidates = useMemo(
    () => departments.filter((d) => d.id !== 'all' && !d.parentId),
    [departments]
  );

  const childrenByParent = useMemo(() => {
    const map: Record<string, Department[]> = {};
    departments.forEach((dept) => {
      if (dept.parentId && dept.parentId !== dept.id) {
        if (!map[dept.parentId]) map[dept.parentId] = [];
        map[dept.parentId].push(dept);
      }
    });
    return map;
  }, [departments]);

  const organizedDepartments = useMemo(() => {
    const validIds = new Set(departments.map((d) => d.id));
    const roots = departments.filter(
      (d) => !d.parentId || !validIds.has(d.parentId) || d.parentId === d.id
    );
    const ordered: Department[] = [];

    roots.forEach((root) => {
      ordered.push(root);
      const children = childrenByParent[root.id] || [];
      const hasEditingChild = children.some((c) => c.id === editingId);
      if (expandedParents[root.id] || hasEditingChild) {
        ordered.push(...children);
      }
    });

    return ordered;
  }, [departments, childrenByParent, expandedParents, editingId]);

  const parentsWithChildrenCount = useMemo(
    () =>
      Object.values(childrenByParent).filter((list) => list.length > 0).length,
    [childrenByParent]
  );

  const handleQuickToggleHighlightStyle = (deptId: string) => {
    const target = departments.find((d) => d.id === deptId);
    if (!target || target.id === 'all') return;

    const nextLabel = toggleHighlightDecoration(target.label);
    const isNowHighlighted = hasHighlightDecoration(nextLabel);

    const updated = departments.map((d) =>
      d.id === deptId
        ? {
            ...d,
            label: nextLabel,
          }
        : d
    );

    const reordered = organizeTopHighlights(updated, {
      sortRegularAlpha: !isNowHighlighted,
    });

    onSaveDepartments(reordered);
    showFeedback(
      isNowHighlighted
        ? `Destaque ativado e movido para o topo: ${nextLabel}`
        : `Destaque removido e reposicionado: ${nextLabel}`
    );
  };

  const handleSortAlphabetically = () => {
    const sortedList = organizeTopHighlights(departments, {
      sortRegularAlpha: true,
      sortChildrenAlpha: true,
    });

    onSaveDepartments(sortedList);
    showFeedback(
      'Categorias ordenadas de A–Z com todos os destaques fixos no topo!'
    );
  };

  const selectedDeptSet = useMemo(
    () => new Set(selectedDeptIds),
    [selectedDeptIds]
  );

  const toggleSelectDept = (deptId: string) => {
    setConfirmBulkDelete(false);
    setSelectedDeptIds((prev) =>
      prev.includes(deptId)
        ? prev.filter((id) => id !== deptId)
        : [...prev, deptId]
    );
  };

  const handleToggleSelectAllChildrenOfParent = (parentId: string) => {
    setConfirmBulkDelete(false);
    const deletableChildren = (childrenByParent[parentId] || []).filter(
      (c) => !c.isSystem
    );
    if (deletableChildren.length === 0) return;

    const allChecked = deletableChildren.every((c) =>
      selectedDeptSet.has(c.id)
    );

    if (allChecked) {
      const childIds = new Set(deletableChildren.map((c) => c.id));
      setSelectedDeptIds((prev) => prev.filter((id) => !childIds.has(id)));
    } else {
      const merged = new Set(selectedDeptIds);
      deletableChildren.forEach((c) => merged.add(c.id));
      setSelectedDeptIds(Array.from(merged));
    }
  };

  const handleBulkDeleteDepartments = () => {
    if (selectedDeptIds.length === 0) return;
    if (!confirmBulkDelete) {
      setConfirmBulkDelete(true);
      return;
    }

    const idsToDelete = new Set(selectedDeptIds);
    const deletedMap = new Map<string, Department>();
    departments.forEach((d) => {
      if (idsToDelete.has(d.id) && !d.isSystem) {
        deletedMap.set(d.id, d);
      }
    });

    if (deletedMap.size === 0) {
      setSelectedDeptIds([]);
      setConfirmBulkDelete(false);
      return;
    }

    const fallbackRootId =
      departments.find(
        (d) =>
          !idsToDelete.has(d.id) &&
          !d.parentId &&
          !PINNED_TOP_IDS.has(d.id)
      )?.id || 'utilidades-gerais';

    let movedProductsCount = 0;
    const updatedProducts = products.map((prod) => {
      const deletedDept = deletedMap.get(prod.department);
      if (!deletedDept) return prod;

      movedProductsCount += 1;
      const targetParent =
        deletedDept.parentId && !idsToDelete.has(deletedDept.parentId)
          ? deletedDept.parentId
          : fallbackRootId;

      return {
        ...prod,
        department: targetParent,
      };
    });

    if (movedProductsCount > 0) {
      onSaveProducts(updatedProducts);
    }

    const nextDepts = departments
      .filter((d) => !deletedMap.has(d.id))
      .map((d) =>
        d.parentId && deletedMap.has(d.parentId)
          ? { ...d, parentId: undefined }
          : d
      );

    onSaveDepartments(nextDepts);
    const removedCount = deletedMap.size;
    setSelectedDeptIds([]);
    setConfirmBulkDelete(false);
    if (editingId && deletedMap.has(editingId)) {
      setEditingId(null);
    }

    showFeedback(
      movedProductsCount > 0
        ? `${removedCount} ${
            removedCount === 1 ? 'item excluído' : 'itens excluídos'
          } (${movedProductsCount} produtos movidos para a categoria pai)`
        : `${removedCount} ${
            removedCount === 1 ? 'item excluído' : 'itens excluídos'
          } em lote!`
    );
  };

  const toggleParentExpand = (parentId: string) => {
    setExpandedParents((prev) => ({
      ...prev,
      [parentId]: !prev[parentId],
    }));
  };

  const handleExpandAll = () => {
    const next: Record<string, boolean> = {};
    Object.keys(childrenByParent).forEach((parentId) => {
      next[parentId] = true;
    });
    setExpandedParents(next);
  };

  const handleCollapseAll = () => {
    setExpandedParents({});
  };

  const batchPreview = useMemo(() => {
    const items = parseBatchCategoriesText(batchText);
    const existingRootKeys = new Set(
      departments
        .filter((d) => !d.parentId)
        .map((d) => normalizeKey(d.label))
    );
    const existingSubKeys = new Set(
      departments
        .filter((d) => Boolean(d.parentId))
        .map((d) => {
          const parent = departments.find((p) => p.id === d.parentId);
          return `${normalizeKey(parent?.label || '')}::${normalizeKey(d.label)}`;
        })
    );

    let newRoots = 0;
    let newSubs = 0;
    let skipped = 0;

    items.forEach((item) => {
      if (!item.isSub) {
        const key = normalizeKey(item.label);
        if (existingRootKeys.has(key)) {
          skipped += 1;
        } else {
          existingRootKeys.add(key);
          newRoots += 1;
        }
      } else {
        const subKey = `${normalizeKey(item.parentLabel || '')}::${normalizeKey(item.label)}`;
        if (existingSubKeys.has(subKey)) {
          skipped += 1;
        } else {
          existingSubKeys.add(subKey);
          newSubs += 1;
        }
      }
    });

    return { items, newRoots, newSubs, skipped };
  }, [batchText, departments]);

  const handleImportBatch = () => {
    const parsedItems = parseBatchCategoriesText(batchText);
    if (parsedItems.length === 0) return;

    const existingIds = new Set(departments.map((d) => d.id));
    const rootByNormKey = new Map<string, Department>();

    departments
      .filter((d) => !d.parentId)
      .forEach((d) => {
        rootByNormKey.set(normalizeKey(d.label), d);
      });

    const existingSubKeys = new Set(
      departments
        .filter((d) => Boolean(d.parentId))
        .map((d) => `${d.parentId}::${normalizeKey(d.label)}`)
    );

    const createdList: Department[] = [];
    const autoExpandMap: Record<string, boolean> = {};

    for (const item of parsedItems) {
      if (!item.isSub) {
        const norm = normalizeKey(item.label);
        if (!rootByNormKey.has(norm)) {
          const newDept: Department = {
            id: buildSlug(item.label, existingIds),
            label: item.label,
            shortLabel: formatShortLabel(item.label),
            description: `Linha completa de ${formatShortLabel(item.label)} para revenda no atacado.`,
          };
          rootByNormKey.set(norm, newDept);
          createdList.push(newDept);
        }
      } else if (item.parentLabel) {
        const parentNorm = normalizeKey(item.parentLabel);
        const parentDept = rootByNormKey.get(parentNorm);
        if (parentDept) {
          const subKey = `${parentDept.id}::${normalizeKey(item.label)}`;
          if (!existingSubKeys.has(subKey)) {
            existingSubKeys.add(subKey);
            const newSub: Department = {
              id: buildSlug(`${parentDept.shortLabel}-${item.label}`, existingIds),
              label: item.label,
              shortLabel: formatShortLabel(item.label),
              description: `Subcategoria de ${parentDept.label} — produtos para revenda.`,
              parentId: parentDept.id,
            };
            createdList.push(newSub);
            autoExpandMap[parentDept.id] = true;
          }
        }
      }
    }

    if (createdList.length === 0) {
      showFeedback('Todas as categorias da lista já estavam cadastradas');
      return;
    }

    onSaveDepartments(organizeTopHighlights([...departments, ...createdList]));
    if (Object.keys(autoExpandMap).length > 0) {
      setExpandedParents((prev) => ({ ...prev, ...autoExpandMap }));
    }
    setBatchText('');
    setIsBatchOpen(false);
    showFeedback(
      `${createdList.length} ${
        createdList.length === 1 ? 'item criado' : 'itens criados'
      } em lote com sucesso!`
    );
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
    const childIds = (childrenByParent[deptId] || []).map((d) => d.id);
    return product.department === deptId || childIds.includes(product.department);
  };

  const handleToggleProductInCategory = (productId: string, deptId: string) => {
    if (deptId === 'all') return;

    const fallbackDept =
      departments.find(
        (d) =>
          !PINNED_TOP_IDS.has(d.id) &&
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

  const handleQuickAddSubcategory = (parentDept: Department) => {
    setNewParentId(parentDept.id);
    setNewLabel('');
    setNewIsHighlighted(false);
    setNewShortLabel('');
    setNewDescription(`Subcategoria de ${parentDept.shortLabel || parentDept.label}`);
    setExpandedParents((prev) => ({ ...prev, [parentDept.id]: true }));
    createInputRef.current?.focus();
    createInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const coreUpper = stripHighlightDecoration(newLabel).toUpperCase();
    if (!coreUpper) return;

    const isHighlighted = newIsHighlighted && !newParentId;
    const finalLabel = isHighlighted ? `.: ${coreUpper} :.` : coreUpper;

    const existingIds = new Set(departments.map((d) => d.id));
    const uniqueId = buildSlug(coreUpper, existingIds);

    const parentObj = newParentId
      ? departments.find((d) => d.id === newParentId)
      : undefined;

    const created: Department = {
      id: uniqueId,
      label: finalLabel,
      shortLabel: newShortLabel.trim() || formatShortLabel(coreUpper),
      description:
        newDescription.trim() ||
        (parentObj
          ? `Subcategoria de ${parentObj.label} — itens selecionados para revenda.`
          : 'Linha especial selecionada pela PRAGH LOPES Distribuidora.'),
      parentId: newParentId || undefined,
    };

    const nextDepartments = organizeTopHighlights([...departments, created]);
    onSaveDepartments(nextDepartments);

    if (parentObj) {
      setExpandedParents((prev) => ({ ...prev, [parentObj.id]: true }));
    }
    setNewLabel('');
    setNewIsHighlighted(false);
    setNewShortLabel('');
    setNewDescription('');
    setNewParentId('');
    showFeedback(
      parentObj
        ? `Subcategoria "${created.label}" criada dentro de ${parentObj.shortLabel}`
        : isHighlighted
        ? `Categoria "${created.label}" criada e colocada no topo!`
        : `Categoria "${created.label}" criada`
    );
  };

  const handleMove = (deptId: string, direction: -1 | 1) => {
    const index = departments.findIndex((d) => d.id === deptId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= departments.length) return;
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
    setEditParentId(dept.parentId || '');
    setProductSearch('');
    setProductFilterMode('all');
  };

  const saveEdit = (id: string) => {
    if (!editLabel.trim()) return;
    const prevDept = departments.find((d) => d.id === id);
    const wasHighlighted = prevDept ? hasHighlightDecoration(prevDept.label) : false;
    const nextUpper = editLabel.trim().toUpperCase();
    const isNowHighlighted = hasHighlightDecoration(nextUpper);

    const updated = departments.map((d) =>
      d.id === id
        ? {
            ...d,
            label: nextUpper,
            shortLabel: editShortLabel.trim() || editLabel.trim(),
            description: editDescription.trim() || d.description,
            parentId:
              editParentId && editParentId !== id ? editParentId : undefined,
          }
        : d
    );

    const finalDepts =
      wasHighlighted !== isNowHighlighted
        ? organizeTopHighlights(updated, { sortRegularAlpha: !isNowHighlighted })
        : updated;

    onSaveDepartments(finalDepts);
    if (editParentId) {
      setExpandedParents((prev) => ({ ...prev, [editParentId]: true }));
    }
    setEditingId(null);
    showFeedback(
      !wasHighlighted && isNowHighlighted
        ? 'Categoria atualizada e movida para o topo!'
        : 'Categoria atualizada'
    );
  };

  const handleDelete = (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    const targetDept = departments.find((d) => d.id === id);
    if (targetDept?.parentId) {
      const updatedProducts = products.map((p) =>
        p.department === id ? { ...p, department: targetDept.parentId! } : p
      );
      onSaveProducts(updatedProducts);
    }

    const nextDepts = departments
      .filter((d) => d.id !== id)
      .map((d) => (d.parentId === id ? { ...d, parentId: undefined } : d));
    onSaveDepartments(nextDepts);
    setSelectedDeptIds((prev) => prev.filter((item) => item !== id));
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
  }, [products, editingId, productSearch, productFilterMode, departments]);

  const editIsHighlighted = hasHighlightDecoration(editLabel);

  return (
    <div className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoFileChange}
        className="hidden"
      />

      {/* Batch Import Categories & Subcategories Panel */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#0B193C] to-[#162A63] text-white">
          <div className="flex items-center gap-2.5">
            <ListPlus className="w-5 h-5 text-[#FACC15] shrink-0" />
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-wide">
                Cadastro em Lote de Categorias & Subcategorias
              </h2>
              <p className="text-xs text-sky-200">
                Cole sua lista completa de uma vez ou importe as 28 categorias padrão com 1 clique
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsBatchOpen((prev) => !prev)}
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0099D6] hover:bg-[#0284C7] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span>{isBatchOpen ? 'Fechar Cadastro em Lote' : 'Abrir Cadastro em Lote'}</span>
          </button>
        </div>

        {isBatchOpen && (
          <div className="p-4 sm:p-5 space-y-4 bg-slate-50/70">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-white p-3 rounded-lg border border-slate-200">
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>Regra simples:</strong> Digite cada <strong>Categoria Principal</strong> em uma linha. Para criar <strong>Subcategorias</strong> dentro dela, coloque <code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[#162A63] font-bold">&gt;</code> ou 2 espaços antes do nome logo abaixo da categoria pai. Categorias já existentes não são duplicadas.
              </p>
              <button
                type="button"
                onClick={() => setBatchText(PRESET_DEPARTMENTS_LIST)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Carregar Lista das 28 Categorias</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Cole ou digite as categorias e subcategorias:
                </label>
                <textarea
                  rows={11}
                  value={batchText}
                  onChange={(e) => setBatchText(e.target.value)}
                  placeholder={`Exemplo:\nAUTOMOTIVOS\n  > Aromatizantes\n  > Limpeza Automotiva\nBRINQUEDOS E JOGOS\n  > Carrinhos\n  > Bonecas\nUD - ART. LIMPEZA\n  > Vassouras\n  > Rodos e Pás`}
                  className="w-full p-3 text-xs font-mono leading-relaxed rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
                />
              </div>

              <div className="flex flex-col">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-slate-700">
                    Prévia da Importação
                  </span>
                  {batchPreview.items.length > 0 && (
                    <span className="text-[11px] font-semibold text-slate-600">
                      <strong className="text-emerald-700">+{batchPreview.newRoots}</strong> categorias ·{' '}
                      <strong className="text-[#0099D6]">+{batchPreview.newSubs}</strong> subcategorias
                      {batchPreview.skipped > 0 && ` · ${batchPreview.skipped} já existem`}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-h-[210px] max-h-[250px] overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                  {batchPreview.items.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-12">
                      A prévia aparecerá aqui assim que você colar ou carregar uma lista à esquerda.
                    </p>
                  ) : (
                    batchPreview.items.map((item, idx) => (
                      <div
                        key={`${item.label}-${idx}`}
                        className={`text-xs flex items-center gap-1.5 py-0.5 ${
                          item.isSub
                            ? 'pl-5 text-[#0099D6] font-semibold'
                            : 'text-[#162A63] font-bold'
                        }`}
                      >
                        {item.isSub && <CornerDownRight className="w-3.5 h-3.5 shrink-0" />}
                        <span>{item.label}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              {batchText.trim() && (
                <button
                  type="button"
                  onClick={() => setBatchText('')}
                  className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Limpar Texto
                </button>
              )}
              <button
                type="button"
                disabled={batchPreview.newRoots + batchPreview.newSubs === 0}
                onClick={handleImportBatch}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-45 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <Check className="w-4 h-4" />
                <span>
                  Importar{' '}
                  {batchPreview.newRoots + batchPreview.newSubs > 0
                    ? `(${batchPreview.newRoots + batchPreview.newSubs} novos)`
                    : 'Estrutura'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Single Category or Subcategory Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#162A63] uppercase">
              Criar Nova Categoria ou Subcategoria Individual
            </h2>
            <p className="text-xs text-slate-500">
              Ative <strong>.: Destaque :.</strong> para criar a categoria já fixada no topo junto com Promoções, Natal e Novidades.
            </p>
          </div>
          {feedback && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
              <Check className="w-3.5 h-3.5" />
              {feedback}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Categoria Pai (Opcional)
            </label>
            <select
              value={newParentId}
              onChange={(e) => {
                setNewParentId(e.target.value);
                if (e.target.value) setNewIsHighlighted(false);
              }}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            >
              <option value="">Nenhuma (Categoria Principal)</option>
              {parentCandidates.map((parent) => (
                <option key={parent.id} value={parent.id}>
                  ↳ Dentro de: {parent.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between gap-1 mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Nome da Categoria / Sub *
              </label>
              {!newParentId && (
                <button
                  type="button"
                  onClick={() => setNewIsHighlighted((prev) => !prev)}
                  title="Aplicar estilo especial .: NOME :. e fixar no topo"
                  className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold border transition-colors cursor-pointer ${
                    newIsHighlighted
                      ? 'bg-[#0B193C] border-[#0B193C] text-[#FACC15]'
                      : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  {newIsHighlighted ? '.: TOPO ATIVO :.' : '.: Destaque :.'}
                </button>
              )}
            </div>
            <input
              ref={createInputRef}
              type="text"
              required
              value={newLabel}
              onChange={(e) => {
                const val = e.target.value;
                setNewLabel(val);
                if (hasHighlightDecoration(val)) {
                  setNewIsHighlighted(true);
                }
              }}
              placeholder={
                newParentId ? 'Ex: VASSOURAS ou RODOS E PÁS' : 'Ex: BLACK FRIDAY ou VERÃO'
              }
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            />
            {newIsHighlighted && !newParentId && newLabel.trim() && (
              <p className="text-[11px] font-bold text-[#162A63] mt-1">
                Irá para o topo como:{' '}
                <span className="text-[#0099D6]">
                  .: {stripHighlightDecoration(newLabel).toUpperCase()} :.
                </span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Rótulo Curto (Mobile)
            </label>
            <input
              type="text"
              value={newShortLabel}
              onChange={(e) => setNewShortLabel(e.target.value)}
              placeholder="Ex: Vassouras"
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
              placeholder="Subtítulo exibido na vitrine"
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          {newParentId && (
            <button
              type="button"
              onClick={() => setNewParentId('')}
              className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Limpar Categoria Pai
            </button>
          )}
          <button
            type="submit"
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {newParentId ? 'Adicionar Subcategoria' : 'Adicionar Categoria'}
            </span>
          </button>
        </div>
      </form>

      {/* Barra Flutuante de Exclusão em Lote de Subcategorias / Categorias */}
      {selectedDeptIds.length > 0 && (
        <div className="sticky top-2 z-30 bg-[#0B193C] text-white border border-rose-400/70 rounded-xl p-3.5 sm:px-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-md bg-rose-600 text-white font-mono-tabular text-xs font-extrabold">
              {selectedDeptIds.length}{' '}
              {selectedDeptIds.length === 1 ? 'selecionada' : 'selecionadas'}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-sky-100">
              Pronto para excluir em lote (produtos vinculados voltam para a categoria pai).
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSelectedDeptIds([]);
                setConfirmBulkDelete(false);
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
            >
              Desmarcar Tudo
            </button>

            <button
              type="button"
              onClick={handleBulkDeleteDepartments}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                confirmBulkDelete
                  ? 'bg-rose-600 hover:bg-rose-700 text-white ring-2 ring-white'
                  : 'bg-rose-500 hover:bg-rose-600 text-white'
              }`}
            >
              <Trash2 className="w-4 h-4" />
              <span>
                {confirmBulkDelete
                  ? `Confirmar Exclusão (${selectedDeptIds.length})`
                  : `Excluir Selecionadas (${selectedDeptIds.length})`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Toolbar de Organização: Ordenar A-Z + Expandir / Recolher Subcategorias */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-xs text-slate-500">
          Ao clicar em <strong className="text-[#162A63]">.: Destaque :.</strong>, a categoria sobe automaticamente para o topo junto com Promoções, Natal e Novidades.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSortAlphabetically}
            title="Ordenar todas as categorias e subcategorias de A a Z, mantendo os destaques fixos no topo"
            className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#162A63] hover:bg-[#0B193C] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
          >
            <ArrowDownAZ className="w-4 h-4 text-[#FACC15]" />
            <span>Ordenar A–Z</span>
          </button>

          {parentsWithChildrenCount > 0 && (
            <>
              <button
                type="button"
                onClick={handleExpandAll}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#162A63] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronsUpDown className="w-3.5 h-3.5 text-[#0099D6]" />
                <span>Expandir Todas</span>
              </button>
              <button
                type="button"
                onClick={handleCollapseAll}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronsDownUp className="w-3.5 h-3.5 text-slate-500" />
                <span>Recolher Todas</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Categories & Subcategories Collapsible Tree List */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {organizedDepartments.map((dept) => {
          const itemCount = products.filter((p) => isProductInCategory(p, dept.id)).length;
          const isEditing = editingId === dept.id;
          const parentDept = dept.parentId
            ? departments.find((d) => d.id === dept.parentId)
            : undefined;
          const isSubcategory = Boolean(parentDept);
          const subcats = !isSubcategory ? childrenByParent[dept.id] || [] : [];
          const deletableSubcats = subcats.filter((c) => !c.isSystem);
          const hasSubcategories = subcats.length > 0;
          const isExpanded =
            Boolean(expandedParents[dept.id]) ||
            subcats.some((c) => c.id === editingId);
          const allChildrenSelected =
            deletableSubcats.length > 0 &&
            deletableSubcats.every((c) => selectedDeptSet.has(c.id));
          const isSelected = selectedDeptSet.has(dept.id);
          const isHighlightedStyle = hasHighlightDecoration(dept.label);
          const rawIdx = departments.findIndex((d) => d.id === dept.id);

          return (
            <div
              key={dept.id}
              className={`p-3.5 sm:px-5 space-y-3 transition-colors ${
                isSelected
                  ? 'bg-rose-50/70 border-l-4 border-l-rose-500'
                  : isSubcategory
                  ? 'bg-slate-50/80 sm:pl-10 border-l-4 border-l-[#0099D6]'
                  : isHighlightedStyle
                  ? 'bg-amber-50/35'
                  : hasSubcategories && isExpanded
                  ? 'bg-sky-50/25'
                  : ''
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {isEditing ? (
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Categoria Pai
                      </label>
                      <select
                        value={editParentId}
                        disabled={Boolean(dept.isSystem)}
                        onChange={(e) => setEditParentId(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                      >
                        <option value="">Nenhuma (Principal)</option>
                        {parentCandidates
                          .filter((p) => p.id !== dept.id)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              ↳ {p.label}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <label className="block text-[11px] font-bold text-slate-600">
                          Título no Menu (Desktop)
                        </label>
                        {dept.id !== 'all' && !editParentId && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditLabel((prev) =>
                                toggleHighlightDecoration(prev)
                              )
                            }
                            title="Alternar estilo .: NOME :. e posição no topo"
                            className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold border transition-colors cursor-pointer ${
                              editIsHighlighted
                                ? 'bg-[#0B193C] border-[#0B193C] text-[#FACC15]'
                                : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                            }`}
                          >
                            {editIsHighlighted ? '.: TOPO ATIVO :.' : '.: Destaque :.'}
                          </button>
                        )}
                      </div>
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
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    {!dept.isSystem && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectDept(dept.id)}
                        aria-label={`Selecionar ${dept.label} para ação em lote`}
                        className="w-4 h-4 mt-1 sm:mt-0 accent-rose-600 rounded cursor-pointer shrink-0"
                      />
                    )}

                    <div
                      role={hasSubcategories ? 'button' : undefined}
                      tabIndex={hasSubcategories ? 0 : undefined}
                      aria-expanded={hasSubcategories ? isExpanded : undefined}
                      onClick={
                        hasSubcategories
                          ? () => toggleParentExpand(dept.id)
                          : undefined
                      }
                      onKeyDown={
                        hasSubcategories
                          ? (e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                toggleParentExpand(dept.id);
                              }
                            }
                          : undefined
                      }
                      className={`min-w-0 flex-1 select-none ${
                        hasSubcategories
                          ? 'cursor-pointer group rounded-lg -m-1.5 p-1.5 hover:bg-slate-100/80 transition-colors'
                          : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        {hasSubcategories && (
                          <span className="w-6 h-6 rounded-md bg-[#162A63]/10 text-[#162A63] group-hover:bg-[#0099D6] group-hover:text-white inline-flex items-center justify-center transition-colors shrink-0">
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </span>
                        )}
                        {isSubcategory && (
                          <CornerDownRight className="w-4 h-4 text-[#0099D6] shrink-0" />
                        )}
                        <span
                          className={`font-display text-sm font-bold transition-colors ${
                            isHighlightedStyle
                              ? 'text-[#0B193C] bg-amber-100/90 border border-amber-300 px-2 py-0.5 rounded'
                              : 'text-[#162A63] group-hover:text-[#0099D6]'
                          }`}
                        >
                          {dept.label}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-slate-500">
                          ({itemCount} {itemCount === 1 ? 'produto' : 'produtos'})
                        </span>
                        {hasSubcategories && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#162A63] bg-sky-100 border border-sky-200 px-2 py-0.5 rounded-full">
                            {subcats.length}{' '}
                            {subcats.length === 1 ? 'subcategoria' : 'subcategorias'} ·{' '}
                            {isExpanded ? 'recolher' : 'abrir'}
                          </span>
                        )}
                        {parentDept && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                            Subcategoria de {parentDept.shortLabel}
                          </span>
                        )}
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
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5 shrink-0 self-end sm:self-center">
                  {dept.id !== 'all' && !isSubcategory && !isEditing && (
                    <button
                      type="button"
                      onClick={() => handleQuickToggleHighlightStyle(dept.id)}
                      title={
                        isHighlightedStyle
                          ? 'Remover destaque do topo e voltar para a lista normal'
                          : 'Destacar com .: NOME :. e levar automaticamente ao topo'
                      }
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        isHighlightedStyle
                          ? 'bg-[#0B193C] border-[#0B193C] text-[#FACC15] hover:bg-[#162A63]'
                          : 'border-amber-300 bg-amber-50/80 text-amber-900 hover:bg-amber-100'
                      }`}
                    >
                      <Sparkles
                        className={`w-3.5 h-3.5 ${
                          isHighlightedStyle ? 'text-[#FACC15]' : 'text-amber-600'
                        }`}
                      />
                      <span>{isHighlightedStyle ? '.: No Topo :.' : '.: Destaque :.'}</span>
                    </button>
                  )}

                  {!isSubcategory &&
                    deletableSubcats.length > 0 &&
                    !isEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedParents((prev) => ({
                            ...prev,
                            [dept.id]: true,
                          }));
                          handleToggleSelectAllChildrenOfParent(dept.id);
                        }}
                        title="Selecionar todas as subcategorias deste grupo para excluir em lote"
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          allChildrenSelected
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : 'border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100'
                        }`}
                      >
                        {allChildrenSelected ? (
                          <CheckSquare className="w-3.5 h-3.5" />
                        ) : (
                          <Square className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {allChildrenSelected
                            ? `Desmarcar subcategorias (${deletableSubcats.length})`
                            : `Selecionar subcategorias (${deletableSubcats.length})`}
                        </span>
                      </button>
                    )}

                  {!isSubcategory && dept.id !== 'all' && !isEditing && (
                    <button
                      type="button"
                      onClick={() => handleQuickAddSubcategory(dept)}
                      title={`Criar subcategoria dentro de ${dept.label}`}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>+ Subcategoria</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleMove(dept.id, -1)}
                    disabled={rawIdx <= 0}
                    aria-label="Mover para cima"
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(dept.id, 1)}
                    disabled={rawIdx >= departments.length - 1}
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
                        <span>Salvar</span>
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
                        Marque ou desmarque para vincular os produtos a esta categoria/subcategoria ou clique em "Trocar Foto".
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
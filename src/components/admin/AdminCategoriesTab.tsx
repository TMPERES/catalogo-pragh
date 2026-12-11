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

/**
 * Reorganiza a árvore mantendo "all" primeiro, seguida por todas as categorias
 * em destaque (Promoções, Natal, Novidades e qualquer .: NOME :.) no topo,
 * e depois as categorias comuns.
 */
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

  // Estado do cadastro em lote
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [batchText, setBatchText] = useState('');

  // Controle de categorias pai expandidas (retraídas por padrão)
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({});

  // Seleção em lote para exclusão de subcategorias/categorias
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

  // Alterna o estilo .: NOME :. e move automaticamente para o topo (ou devolve para A-Z)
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

  // Ordenar categorias e subcategorias de A-Z mantendo todos os destaques no topo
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
          <div className="flex items-center gap-
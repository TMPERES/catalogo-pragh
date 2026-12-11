import { CatalogState, Department, Product } from '../types';
import { getProductBadge } from './format';

const SPECIAL_PINNED_IDS = new Set(['all', 'promocoes', 'natal', 'novidades']);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatWhatsappDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 13 && digits.startsWith('55')) {
    return `(${digits.slice(2, 4)}) ${digits.slice(4, 9)}-${digits.slice(9)}`;
  }
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  return raw;
}

interface PdfProductGroup {
  id: string;
  title: string;
  parentTitle?: string;
  description?: string;
  products: Product[];
}

function buildOrderedGroups(
  departments: Department[],
  products: Product[]
): PdfProductGroup[] {
  const activeProducts = products.filter((p) => p.active !== false);
  const validDeptIds = new Set(departments.map((d) => d.id));

  const childrenByParent: Record<string, Department[]> = {};
  departments.forEach((dept) => {
    if (dept.parentId && validDeptIds.has(dept.parentId) && dept.parentId !== dept.id) {
      if (!childrenByParent[dept.parentId]) childrenByParent[dept.parentId] = [];
      childrenByParent[dept.parentId].push(dept);
    }
  });

  const roots = departments.filter(
    (d) =>
      !SPECIAL_PINNED_IDS.has(d.id) &&
      (!d.parentId || !validDeptIds.has(d.parentId) || d.parentId === d.id)
  );

  const groups: PdfProductGroup[] = [];
  const categorizedProductIds = new Set<string>();

  roots.forEach((root) => {
    const subcats = childrenByParent[root.id] || [];

    const directProducts = activeProducts.filter((p) => p.department === root.id);
    if (directProducts.length > 0) {
      directProducts.forEach((p) => categorizedProductIds.add(p.id));
      groups.push({
        id: root.id,
        title: root.label,
        description: root.description,
        products: directProducts,
      });
    }

    subcats.forEach((sub) => {
      const subProducts = activeProducts.filter((p) => p.department === sub.id);
      if (subProducts.length > 0) {
        subProducts.forEach((p) => categorizedProductIds.add(p.id));
        groups.push({
          id: sub.id,
          title: sub.label,
          parentTitle: root.label,
          description: sub.description,
          products: subProducts,
        });
      }
    });
  });

  const uncategorized = activeProducts.filter(
    (p) => !categorizedProductIds.has(p.id)
  );
  if (uncategorized.length > 0) {
    groups.push({
      id: 'outros-itens',
      title: 'OUTROS PRODUTOS DO CATÁLOGO',
      description: 'Itens disponíveis para revenda no atacado.',
      products: uncategorized,
    });
  }

  return groups;
}

function renderProductCardHtml(product: Product): string {
  const badge = getProductBadge(product);
  const badgeClass =
    badge === 'PROMOÇÃO'
      ? 'badge-promo'
      : badge === 'NOVIDADE'
      ? 'badge-new'
      : badge === 'ALTO GIRO'
      ? 'badge-hot'
      : '';

  const imgSrc = product.imageUrl ? escapeHtml(product.imageUrl) : '';

  return `
    <article class="product-card">
      <div class="product-img-box">
        ${
          badge
            ? `<span class="product-badge ${badgeClass}">${escapeHtml(badge)}</span>`
            : ''
        }
        ${
          imgSrc
            ? `<img src="${imgSrc}" alt="${escapeHtml(product.name)}" loading="eager" />`
            : `<div class="img-placeholder">SEM FOTO</div>`
        }
      </div>
      <div class="product-body">
        <div class="product-meta-row">
          <span class="product-sku">SKU: ${escapeHtml(product.sku)}</span>
          <span class="product-pkg">${escapeHtml(product.packageType)} Fechada</span>
        </div>
        <h3 class="product-name">${escapeHtml(product.name)}</h3>
        ${
          product.brand
            ? `<p class="product-brand">Marca: <strong>${escapeHtml(product.brand)}</strong></p>`
            : ''
        }
        ${
          product.dimensions
            ? `<p class="product-dim">Medidas: ${escapeHtml(product.dimensions)}</p>`
            : ''
        }
      </div>
    </article>
  `;
}
      </div>
      <div class="product-body">
        <div class="product-meta-row">
          <span class="product-sku">SKU: ${escapeHtml(product.sku)}</span>
          <span class="product-pkg">${escapeHtml(product.packageType)} Fechada</span>
        </div>
        <h3 class="product-name">${escapeHtml(product.name)}</h3>
        ${
          product.brand
            ? `<p class="product-brand">Marca: <strong>${escapeHtml(product.brand)}</strong></p>`
            : ''
        }
        ${
          product.specs
            ? `<p class="product-specs">${escapeHtml(product.specs)}</p>`
            : ''
        }
        ${
          product.dimensions
            ? `<p class="product-dim">Medidas: ${escapeHtml(product.dimensions)}</p>`
            : ''
        }
      </div>
    </article>
  `;
}

export function openPrintableCatalogPdf(catalogState: CatalogState): void {
  const groups = buildOrderedGroups(
    catalogState.departments,
    catalogState.products
  );
  const totalActiveProducts = groups.reduce(
    (sum, g) => sum + g.products.length,
    0
  );

  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const whatsappFormatted = formatWhatsappDisplay(
    catalogState.settings.whatsappNumber
  );

  const origin = window.location.origin;
  const logoUrl = `${origin}/assets/aistudio/logo_distribuidora_d830dac3.png`;

  const indexPillsHtml = groups
    .map(
      (g) => `
      <span class="toc-item">
        ${g.parentTitle ? `${escapeHtml(g.parentTitle)} › ` : ''}${escapeHtml(
        g.title
      )} <strong>(${g.products.length})</strong>
      </span>`
    )
    .join('');

  const sectionsHtml = groups
    .map(
      (group) => `
      <section class="category-section">
        <div class="category-header">
          <div>
            ${
              group.parentTitle
                ? `<span class="category-parent">${escapeHtml(
                    group.parentTitle
                  )}</span>`
                : ''
            }
            <h2 class="category-title">${escapeHtml(group.title)}</h2>
            ${
              group.description
                ? `<p class="category-desc">${escapeHtml(group.description)}</p>`
                : ''
            }
          </div>
          <span class="category-count">
            ${group.products.length} ${
        group.products.length === 1 ? 'item' : 'itens'
      }
          </span>
        </div>

        <div class="products-grid">
          ${group.products.map(renderProductCardHtml).join('')}
        </div>
      </section>
    `
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Catálogo Atacado — PRAGH LOPES Distribuidora (${generatedDate})</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 10mm 14mm 10mm;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #f1f5f9;
      font-size: 11px;
      line-height: 1.35;
    }

    .screen-toolbar {
      position: sticky;
      top: 0;
      z-index: 50;
      background: #0b193c;
      color: #ffffff;
      padding: 12px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      box-shadow: 0 4px 14px rgba(11, 25, 60, 0.25);
    }

    .screen-toolbar-info strong {
      color: #facc15;
      font-size: 13px;
      display: block;
    }

    .screen-toolbar-info span {
      font-size: 11px;
      color: #cbd5e1;
    }

    .screen-toolbar-actions {
      display: flex;
      gap: 8px;
    }

    .btn-print {
      background: #10b981;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 9px 16px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .btn-close {
      background: rgba(255, 255, 255, 0.14);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.25);
      border-radius: 8px;
      padding: 9px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .sheet-container {
      max-width: 1020px;
      margin: 18px auto;
      background: #ffffff;
      padding: 22px;
      border-radius: 12px;
      box-shadow: 0 2px 12px rgba(15, 23, 42, 0.08);
    }

    .catalog-cover-header {
      background: linear-gradient(135deg, #0b193c 0%, #162a63 100%);
      color: #ffffff;
      border-radius: 10px;
      padding: 16px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 14px;
    }

    .brand-block {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .brand-logo {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: #ffffff;
      padding: 3px;
      object-fit: contain;
      flex-shrink: 0;
    }

    .brand-title {
      font-size: 19px;
      font-weight: 800;
      letter-spacing: 0.02em;
      line-height: 1.1;
    }

    .brand-subtitle {
      font-size: 11px;
      color: #7dd3fc;
      font-weight: 600;
      margin-top: 3px;
    }

    .brand-pill {
      display: inline-block;
      margin-top: 6px;
      background: #facc15;
      color: #0b193c;
      font-size: 9px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .header-meta {
      text-align: right;
      font-size: 10.5px;
      color: #e2e8f0;
      line-height: 1.5;
    }

    .header-meta strong {
      color: #facc15;
    }

    .toc-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 18px;
    }

    .toc-title {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      color: #162a63;
      letter-spacing: 0.04em;
      margin-bottom: 6px;
    }

    .toc-list {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }

    .toc-item {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      color: #1e293b;
      font-size: 9.5px;
      padding: 2px 7px;
      border-radius: 5px;
    }

    .category-section {
      margin-bottom: 20px;
    }

    .category-header {
      background: #162a63;
      color: #ffffff;
      border-left: 5px solid #0099d6;
      border-radius: 6px;
      padding: 8px 12px;
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      break-after: avoid;
      page-break-after: avoid;
    }

    .category-parent {
      display: block;
      font-size: 9px;
      font-weight: 700;
      color: #7dd3fc;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .category-title {
      font-size: 13px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .category-desc {
      font-size: 9.5px;
      color: #cbd5e1;
      margin-top: 1px;
    }

    .category-count {
      background: rgba(255, 255, 255, 0.14);
      color: #facc15;
      font-size: 10px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 999px;
      white-space: nowrap;
    }

    .products-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 9px;
    }

    .product-card {
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      background: #ffffff;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .product-img-box {
      position: relative;
      height: 112px;
      background: #ffffff;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 6px;
    }

    .product-img-box img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }

    .img-placeholder {
      font-size: 9px;
      font-weight: 700;
      color: #94a3b8;
    }

    .product-badge {
      position: absolute;
      top: 5px;
      left: 5px;
      font-size: 8px;
      font-weight: 800;
      padding: 2px 5px;
      border-radius: 4px;
      letter-spacing: 0.03em;
    }

    .badge-promo {
      background: #dc2626;
      color: #ffffff;
    }

    .badge-new {
      background: #0099d6;
      color: #ffffff;
    }

    .badge-hot {
      background: #facc15;
      color: #0b193c;
    }

    .product-body {
      padding: 7px 8px;
      display: flex;
      flex-direction: column;
      gap: 3px;
      flex: 1;
    }

    .product-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
    }

    .product-sku {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 8.5px;
      font-weight: 700;
      color: #162a63;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      padding: 1px 4px;
      border-radius: 3px;
    }

    .product-pkg {
      font-size: 8.5px;
      font-weight: 700;
      color: #065f46;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      padding: 1px 4px;
      border-radius: 3px;
      white-space: nowrap;
    }

    .product-name {
      font-size: 10px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.25;
      margin-top: 1px;
    }

    .product-brand {
      font-size: 8.5px;
      color: #475569;
    }

    .product-specs {
      font-size: 8.5px;
      color: #475569;
      line-height: 1.25;
    }

    .product-dim {
      font-size: 8px;
      color: #64748b;
    }

    .catalog-footer {
      margin-top: 16px;
      padding-top: 10px;
      border-top: 1px solid #cbd5e1;
      text-align: center;
      font-size: 9.5px;
      color: #475569;
    }

    @media print {
      body {
        background: #ffffff;
      }
      .screen-toolbar {
        display: none !important;
      }
      .sheet-container {
        max-width: none;
        margin: 0;
        padding: 0;
        box-shadow: none;
        border-radius: 0;
      }
    }
  </style>
</head>
<body>
  <div class="screen-toolbar">
    <div class="screen-toolbar-info">
      <strong>Pré-visualização do Catálogo PDF (${totalActiveProducts} produtos em ${groups.length} seções)</strong>
      <span>Na janela de impressão, selecione "Salvar como PDF" (ative "Gráficos de segundo plano" se desejar as faixas coloridas).</span>
    </div>
    <div class="screen-toolbar-actions">
      <button type="button" class="btn-print" onclick="window.print()">Salvar PDF / Imprimir</button>
      <button type="button" class="btn-close" onclick="window.close()">Fechar Aba</button>
    </div>
  </div>

  <div class="sheet-container">
    <header class="catalog-cover-header">
      <div class="brand-block">
        <img src="${escapeHtml(logoUrl)}" alt="PRAGH LOPES" class="brand-logo" />
        <div>
          <div class="brand-title">PRAGH LOPES DISTRIBUIDORA</div>
          <div class="brand-subtitle">Catálogo Comercial Atacadista — Utilidades Domésticas &amp; Variedades</div>
          <span class="brand-pill">Venda Exclusiva no Atacado • Lojistas e CNPJ</span>
        </div>
      </div>

      <div class="header-meta">
        <div><strong>Emissão:</strong> ${escapeHtml(generatedDate)}</div>
        <div><strong>Total:</strong> ${totalActiveProducts} itens ativos</div>
        ${
          whatsappFormatted
            ? `<div><strong>WhatsApp:</strong> ${escapeHtml(whatsappFormatted)}</div>`
            : ''
        }
      </div>
    </header>

    ${
      groups.length > 0
        ? `<div class="toc-box">
            <div class="toc-title">Índice de Categorias &amp; Subcategorias (${groups.length})</div>
            <div class="toc-list">${indexPillsHtml}</div>
          </div>`
        : ''
    }

    ${
      sectionsHtml ||
      '<p style="padding: 24px; text-align: center; color: #64748b;">Nenhum produto ativo cadastrado no momento.</p>'
    }

    <footer class="catalog-footer">
      <strong>PRAGH LOPES Distribuidora Atacadista</strong> • Venda exclusiva em caixas e fardos fechados para lojistas com CNPJ.
      Solicite sua tabela de preços atualizada pelo WhatsApp${
        whatsappFormatted ? `: ${escapeHtml(whatsappFormatted)}` : ''
      }.
    </footer>
  </div>

  <script>
    window.addEventListener('load', function () {
      var images = Array.prototype.slice.call(document.images);
      var pending = images.filter(function (img) { return !img.complete; });
      var printed = false;

      function triggerPrint() {
        if (printed) return;
        printed = true;
        setTimeout(function () {
          window.print();
        }, 300);
      }

      if (pending.length === 0) {
        triggerPrint();
        return;
      }

      var done = 0;
      pending.forEach(function (img) {
        img.addEventListener('load', check);
        img.addEventListener('error', check);
      });

      function check() {
        done += 1;
        if (done >= pending.length) {
          triggerPrint();
        }
      }

      setTimeout(triggerPrint, 3500);
    });
  </script>
</body>
</html>`;

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert(
      'O navegador bloqueou a abertura da aba do PDF. Permita pop-ups para este site e clique novamente em "Gerar Catálogo PDF".'
    );
    return;
  }

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
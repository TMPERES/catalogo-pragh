import { renderToStaticMarkup } from 'react-dom/server';
import { CartItem, CoastalCity } from '../types';
import {
  formatCnpjMask,
  formatWhatsAppDisplay,
  getProductPackaging,
} from './format';
import { ProductIllustration } from '../components/ProductIllustration';

export interface GenerateQuoteImageParams {
  items: CartItem[];
  storeName: string;
  cnpj: string;
  city: CoastalCity | '';
  whatsappNumber: string;
}

function loadImage(src: string, useCors = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

async function loadProductThumbnail(
  item: CartItem
): Promise<HTMLImageElement | null> {
  const rawUrl = item.product.imageUrl?.trim();
  if (rawUrl) {
    const isLocalOrData =
      rawUrl.startsWith('data:') ||
      rawUrl.startsWith('/') ||
      rawUrl.startsWith(window.location.origin);
    try {
      return await loadImage(rawUrl, !isLocalOrData);
    } catch {
      // Fallback to vector illustration
    }
  }

  try {
    const rawSvg = renderToStaticMarkup(
      <ProductIllustration sku={item.product.sku} name={item.product.name} />
    );
    const sizedSvg = rawSvg.includes('width=')
      ? rawSvg
      : rawSvg.replace('<svg ', '<svg width="200" height="180" ');
    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      sizedSvg
    )}`;
    return await loadImage(svgDataUrl, false);
  } catch {
    return null;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${currentLine} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      currentLine = candidate;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [currentLine, ...words.slice(i + 1)].join(' ');
        let truncated = rest;
        while (
          truncated.length > 3 &&
          ctx.measureText(`${truncated}...`).width > maxWidth
        ) {
          truncated = truncated.slice(0, -1);
        }
        lines.push(
          truncated === rest ? rest : `${truncated.trimEnd()}...`
        );
        return lines;
      }
    }
  }

  lines.push(currentLine);
  return lines;
}

function drawContainedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  const iw = img.naturalWidth || img.width || 200;
  const ih = img.naturalHeight || img.height || 200;
  const scale = Math.min(boxW / iw, boxH / ih);
  const drawW = iw * scale;
  const drawH = ih * scale;
  const drawX = boxX + (boxW - drawW) / 2;
  const drawY = boxY + (boxH - drawH) / 2;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

export async function generateQuoteImageBlob(
  params: GenerateQuoteImageParams
): Promise<Blob> {
  const { items, storeName, cnpj, city, whatsappNumber } = params;

  const totalUnits = items.reduce(
    (sum, item) => sum + Math.max(1, item.boxes || 1),
    0
  );

  const [logoImg, itemThumbs] = await Promise.all([
    loadImage('/assets/aistudio/logo_distribuidora_d830dac3.png', false).catch(
      () => null
    ),
    Promise.all(items.map((item) => loadProductThumbnail(item))),
  ]);

  const width = 1080;
  const padX = 44;
  const contentW = width - padX * 2;
  const headerH = 164;
  const retailerBoxH = 178;
  const sectionHeaderH = 54;
  const rowH = 128;
  const rowGap = 14;
  const summaryH = 108;
  const footerH = 92;

  const listHeight =
    items.length > 0 ? items.length * rowH + (items.length - 1) * rowGap : 100;

  const totalHeight =
    headerH +
    28 +
    retailerBoxH +
    26 +
    sectionHeaderH +
    listHeight +
    26 +
    summaryH +
    24 +
    footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar o canvas para gerar a imagem.');
  }

  const fontSans =
    '"Inter", "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  const fontMono =
    '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, monospace';

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, width, totalHeight);

  // 1. INSTITUTIONAL HEADER
  const headerGrad = ctx.createLinearGradient(0, 0, width, headerH);
  headerGrad.addColorStop(0, '#0B193C');
  headerGrad.addColorStop(1, '#162A63');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, width, headerH);

  ctx.fillStyle = '#0099D6';
  ctx.fillRect(0, headerH - 6, width, 6);

  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 0, width, 5);

  const logoCenterX = padX + 54;
  const logoCenterY = headerH / 2 + 1;
  const logoRadius = 48;
  ctx.save();
  ctx.beginPath();
  ctx.arc(logoCenterX, logoCenterY, logoRadius + 4, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, logoRadius, 0, Math.PI * 2);
    ctx.clip();
    drawContainedImage(
      ctx,
      logoImg,
      logoCenterX - logoRadius,
      logoCenterY - logoRadius,
      logoRadius * 2,
      logoRadius * 2
    );
    ctx.restore();
  }

  const titleX = padX + 126;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 30px ${fontSans}`;
  ctx.textBaseline = 'top';
  ctx.fillText('PRAGH LOPES DISTRIBUIDORA', titleX, 34);

  ctx.fillStyle = '#7DD3FC';
  ctx.font = `700 16px ${fontSans}`;
  ctx.fillText('SOLICITAÇÃO DE COTAÇÃO ATACADO · EXCLUSIVO CNPJ', titleX, 74);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `500 14px ${fontSans}`;
  const dateLabel = new Date().toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  ctx.fillText(`Emitido em ${dateLabel}`, titleX, 105);

  // Right Header Selected Units Badge
  const badgeW = 230;
  const badgeH = 74;
  const badgeX = width - padX - badgeW;
  const badgeY = 44;
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#FACC15';
  ctx.font = `700 12px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.fillText('TOTAL SOLICITADO', badgeX + badgeW / 2, badgeY + 14);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 22px ${fontMono}`;
  ctx.fillText(
    `${totalUnits} ${totalUnits === 1 ? 'UNIDADE' : 'UNIDADES'}`,
    badgeX + badgeW / 2,
    badgeY + 36
  );
  ctx.textAlign = 'left';

  // 2. RETAILER INFO CARD
  let cursorY = headerH + 28;
  drawRoundedRect(ctx, padX, cursorY, contentW, retailerBoxH, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  drawRoundedRect(ctx, padX, cursorY, 10, retailerBoxH, 5);
  ctx.fillStyle = '#0099D6';
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#162A63';
  ctx.font = `800 15px ${fontSans}`;
  ctx.fillText('IDENTIFICAÇÃO DO LOJISTA', padX + 28, cursorY + 20);

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX + 28, cursorY + 48);
  ctx.lineTo(padX + contentW - 24, cursorY + 48);
  ctx.stroke();

  const displayStore = storeName.trim() || 'Não informado';
  const displayCnpj = cnpj.trim() ? formatCnpjMask(cnpj) : 'Não informado';
  const displayCity = city.trim() || 'Litoral Paulista';

  ctx.fillStyle = '#64748B';
  ctx.font = `700 13px ${fontSans}`;
  ctx.fillText('LOJA / RAZÃO SOCIAL', padX + 28, cursorY + 62);
  ctx.fillStyle = '#0B193C';
  ctx.font = `700 20px ${fontSans}`;
  const storeLine = wrapTextLines(ctx, displayStore.toUpperCase(), contentW - 60, 1)[0];
  ctx.fillText(storeLine, padX + 28, cursorY + 82);

  const col2X = padX + 460;
  ctx.fillStyle = '#64748B';
  ctx.font = `700 13px ${fontSans}`;
  ctx.fillText('CNPJ', padX + 28, cursorY + 120);
  ctx.fillText('CIDADE (LITORAL PAULISTA)', col2X, cursorY + 120);

  ctx.fillStyle = '#0B193C';
  ctx.font = `700 19px ${fontMono}`;
  ctx.fillText(displayCnpj, padX + 28, cursorY + 140);

  ctx.font = `700 19px ${fontSans}`;
  ctx.fillText(displayCity, col2X, cursorY + 140);

  cursorY += retailerBoxH + 26;

  // 3. PRODUCTS LIST SECTION HEADER
  ctx.fillStyle = '#162A63';
  ctx.font = `800 18px ${fontSans}`;
  ctx.fillText(
    `PRODUTOS SELECIONADOS (${items.length} ${items.length === 1 ? 'ITEM' : 'ITENS'})`,
    padX,
    cursorY + 6
  );

  ctx.fillStyle = '#64748B';
  ctx.font = `600 14px ${fontSans}`;
  ctx.textAlign = 'right';
  ctx.fillText('QUANTIDADE POR PRODUTO', width - padX, cursorY + 8);
  ctx.textAlign = 'left';

  cursorY += sectionHeaderH;

  // 4. PRODUCT ROWS WITH THUMBNAILS, SKU, NAME & REQUESTED UNITS
  items.forEach((item, index) => {
    const rowY = cursorY + index * (rowH + rowGap);
    const requestedUnits = Math.max(1, item.boxes || 1);

    drawRoundedRect(ctx, padX, rowY, contentW, rowH, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    const thumbSize = 96;
    const thumbX = padX + 16;
    const thumbY = rowY + (rowH - thumbSize) / 2;
    drawRoundedRect(ctx, thumbX, thumbY, thumbSize, thumbSize, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.stroke();

    const thumbImg = itemThumbs[index];
    if (thumbImg) {
      drawContainedImage(
        ctx,
        thumbImg,
        thumbX + 6,
        thumbY + 6,
        thumbSize - 12,
        thumbSize - 12
      );
    } else {
      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 13px ${fontMono}`;
      ctx.textAlign = 'center';
      ctx.fillText(item.product.sku, thumbX + thumbSize / 2, thumbY + 42);
      ctx.textAlign = 'left';
    }

    const infoX = thumbX + thumbSize + 20;
    const tagBoxW = 215;
    const infoMaxW = contentW - (infoX - padX) - tagBoxW - 24;

    const skuText = `SKU ${item.product.sku} · ${getProductPackaging(item.product)}`;
    ctx.font = `700 13px ${fontMono}`;
    const skuPillW = Math.min(infoMaxW, ctx.measureText(skuText).width + 20);
    drawRoundedRect(ctx, infoX, rowY + 18, skuPillW, 26, 6);
    ctx.fillStyle = '#0B193C';
    ctx.fill();

    ctx.fillStyle = '#FACC15';
    ctx.fillText(skuText, infoX + 10, rowY + 24);

    ctx.fillStyle = '#162A63';
    ctx.font = `800 19px ${fontSans}`;
    const nameLines = wrapTextLines(ctx, item.product.name.toUpperCase(), infoMaxW, 2);
    nameLines.forEach((line, lineIdx) => {
      ctx.fillText(line, infoX, rowY + 56 + lineIdx * 26);
    });

    // Right Quantity Box
    const tagX = padX + contentW - tagBoxW - 16;
    const tagY = rowY + 18;
    const tagH = rowH - 36;
    drawRoundedRect(ctx, tagX, tagY, tagBoxW, tagH, 10);
    ctx.fillStyle = '#F1F5F9';
    ctx.fill();
    ctx.strokeStyle = '#0099D6';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = `700 12px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText('QUANTIDADE', tagX + tagBoxW / 2, tagY + 14);

    ctx.fillStyle = '#0B193C';
    ctx.font = `800 22px ${fontMono}`;
    ctx.fillText(
      `${requestedUnits} ${requestedUnits === 1 ? 'UN.' : 'UNID.'}`,
      tagX + tagBoxW / 2,
      tagY + 40
    );
    ctx.textAlign = 'left';
  });

  cursorY += listHeight + 26;

  // 5. SUMMARY BAR
  drawRoundedRect(ctx, padX, cursorY, contentW, summaryH, 12);
  ctx.fillStyle = '#F1F5F9';
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = '#162A63';
  ctx.font = `800 18px ${fontSans}`;
  ctx.fillText(
    `RESUMO: ${items.length} ${
      items.length === 1 ? 'PRODUTO' : 'PRODUTOS'
    } · TOTAL DE ${totalUnits} ${totalUnits === 1 ? 'UNIDADE' : 'UNIDADES'}`,
    padX + 24,
    cursorY + 22
  );

  ctx.fillStyle = '#475569';
  ctx.font = `600 15px ${fontSans}`;
  ctx.fillText(
    'Consulte os valores unitários e condições de atacado no atendimento oficial.',
    padX + 24,
    cursorY + 56
  );

  cursorY += summaryH + 24;

  // 6. INSTITUTIONAL FOOTER
  ctx.fillStyle = '#0B193C';
  ctx.fillRect(0, cursorY, width, footerH);
  ctx.fillStyle = '#0099D6';
  ctx.fillRect(0, cursorY, width, 4);

  ctx.fillStyle = '#FACC15';
  ctx.font = `800 15px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    'VENDA EXCLUSIVA NO ATACADO • ATENDIMENTO SOMENTE PARA LOJISTAS E CNPJ',
    width / 2,
    cursorY + 22
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 15px ${fontSans}`;
  ctx.fillText(
    `PRAGH LOPES Distribuidora  ·  WhatsApp Oficial: ${formatWhatsAppDisplay(
      whatsappNumber
    )}`,
    width / 2,
    cursorY + 52
  );
  ctx.textAlign = 'left';

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Falha ao converter o print da cotação para PNG.'));
        }
      },
      'image/png',
      1
    );
  });
}

export function downloadQuotePngBlob(
  blob: Blob,
  filename = 'cotacao-pragh-lopes.png'
): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
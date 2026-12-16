import {
  DEFAULT_MENU_IMAGE,
  DEFAULT_MENU_ITEMS,
  DEFAULT_MENU_SETTINGS,
  MENU_FIELD_LIMITS,
  formatPrice,
  groupItemsBySection,
} from '../data/defaultMenu';
import type { MenuItemData, MenuSectionKey, MenuSettingsData } from '../types/menu';

export interface SectionBoxGeometry {
  colLeft: number;
  dividerX: number;
  colRight: number;
  listTop: number;
  listBottom: number;
  firstCenterY: number;
  rowPitch: number;
}

export interface BannerGeometry {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export const ORIGINAL_CANVAS_SIZE = {
  width: 1752,
  height: 2336,
} as const;

export const ORIGINAL_SECTION_GEOMETRY: Record<MenuSectionKey, SectionBoxGeometry> = {
  easternRight: {
    colLeft: 1180,
    dividerX: 1307,
    colRight: 1667,
    listTop: 520,
    listBottom: 2168,
    firstCenterY: 549,
    rowPitch: 42.9,
  },
  easternMiddle: {
    colLeft: 630,
    dividerX: 754,
    colRight: 1121,
    listTop: 570,
    listBottom: 1468,
    firstCenterY: 592.5,
    rowPitch: 42.9,
  },
  easternMixed: {
    colLeft: 630,
    dividerX: 754,
    colRight: 1121,
    listTop: 1554,
    listBottom: 2158,
    firstCenterY: 1579.5,
    rowPitch: 42.9,
  },
  western: {
    colLeft: 84,
    dividerX: 208,
    colRight: 571,
    listTop: 522,
    listBottom: 1462,
    firstCenterY: 545.5,
    rowPitch: 42.45,
  },
  tortes: {
    colLeft: 84,
    dividerX: 208,
    colRight: 571,
    listTop: 1646,
    listBottom: 2168,
    firstCenterY: 1668.5,
    rowPitch: 42.45,
  },
};

export const ORIGINAL_BANNER_GEOMETRY: Record<
  Exclude<MenuSectionKey, 'easternMixed'>,
  BannerGeometry
> = {
  easternRight: { cx: 1425, cy: 430, rx: 148, ry: 34 },
  easternMiddle: { cx: 876, cy: 474, rx: 148, ry: 34 },
  western: { cx: 328, cy: 430, rx: 148, ry: 34 },
  tortes: { cx: 328, cy: 1554, rx: 130, ry: 32 },
};

export interface SectionDiffResult {
  mode: 'unchanged' | 'in_place' | 'reflow';
  changedIndices: number[];
}

export function analyzeSectionDiff(
  currentSectionItems: MenuItemData[],
  defaultSectionItems: MenuItemData[]
): SectionDiffResult {
  if (currentSectionItems.length !== defaultSectionItems.length) {
    return { mode: 'reflow', changedIndices: [] };
  }

  const changedIndices: number[] = [];
  for (let i = 0; i < currentSectionItems.length; i++) {
    const cur = currentSectionItems[i];
    const def = defaultSectionItems[i];
    if (cur.id !== def.id) {
      return { mode: 'reflow', changedIndices: [] };
    }
    if (cur.name.trim() !== def.name.trim() || cur.price !== def.price) {
      changedIndices.push(i);
    }
  }

  if (changedIndices.length === 0) {
    return { mode: 'unchanged', changedIndices: [] };
  }
  return { mode: 'in_place', changedIndices };
}

export interface DynamicRowMetrics {
  rowPitch: number;
  fontSize: number;
  yCenters: number[];
}

export function computeDynamicRowMetrics(
  geom: SectionBoxGeometry,
  itemCount: number
): DynamicRowMetrics {
  if (itemCount <= 0) {
    return { rowPitch: geom.rowPitch, fontSize: 29, yCenters: [] };
  }

  const availableHeight = Math.max(80, geom.listBottom - geom.listTop - 16);
  const topStart = geom.listTop + 12;
  const maxNaturalBottom = geom.firstCenterY + (itemCount - 1) * geom.rowPitch + 20;

  if (maxNaturalBottom <= geom.listBottom) {
    const yCenters = Array.from(
      { length: itemCount },
      (_, idx) => geom.firstCenterY + idx * geom.rowPitch
    );
    return { rowPitch: geom.rowPitch, fontSize: 29, yCenters };
  }

  const fittedPitch = Math.max(18, Math.min(geom.rowPitch, availableHeight / itemCount));
  const fittedFont = Math.max(14, Math.min(29, Math.floor(fittedPitch * 0.68)));
  const yCenters = Array.from(
    { length: itemCount },
    (_, idx) => topStart + (idx + 0.5) * fittedPitch
  );
  return { rowPitch: fittedPitch, fontSize: fittedFont, yCenters };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تعذر تحميل الصورة الأساسية للمعالجة.'));
    img.src = src;
  });
}

const ORIGINAL_STYLE = {
  itemTextColor: '#f7f5f7',
  itemFontWeight: '700',
  itemBaseSize: 31,
  priceBaseSize: 33,
  titleColor: '#fee0ae',
  bannerTextColor: '#e8cba8',
  footerColor: '#ebcfa9',
} as const;

function clampCanvasCoord(val: number, max: number): number {
  return Math.max(0, Math.min(max - 1, Math.round(val)));
}

function sampleCleanBgRgb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fallback = '#1d101c'
): string {
  try {
    const cx = clampCanvasCoord(x, ORIGINAL_CANVAS_SIZE.width);
    const cy = clampCanvasCoord(y, ORIGINAL_CANVAS_SIZE.height);
    let bestLum = Number.POSITIVE_INFINITY;
    let bestRgb = fallback;

    for (let dy = -2; dy <= 2; dy += 2) {
      const sy = clampCanvasCoord(cy + dy, ORIGINAL_CANVAS_SIZE.height);
      const px = ctx.getImageData(cx, sy, 1, 1).data;
      const lum = px[0] + px[1] + px[2];
      if (lum < bestLum) {
        bestLum = lum;
        bestRgb = `rgb(${px[0]}, ${px[1]}, ${px[2]})`;
      }
    }
    return bestRgb;
  } catch {
    return fallback;
  }
}

function createHorizontalBgFill(
  ctx: CanvasRenderingContext2D,
  xStart: number,
  xEnd: number,
  ySample: number,
  fallback = '#1d101c'
): CanvasGradient {
  const grad = ctx.createLinearGradient(xStart, 0, xEnd, 0);
  const left = sampleCleanBgRgb(ctx, xStart + 10, ySample, fallback);
  const mid = sampleCleanBgRgb(ctx, (xStart + xEnd) / 2, ySample, fallback);
  const right = sampleCleanBgRgb(ctx, xEnd - 10, ySample, fallback);
  grad.addColorStop(0, left);
  grad.addColorStop(0.5, mid);
  grad.addColorStop(1, right);
  return grad;
}

function fitFontText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  baseSize: number,
  weight: string,
  family: string,
  style = ''
): number {
  let size = baseSize;
  while (size > 12) {
    ctx.font = `${style ? `${style} ` : ''}${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  return size;
}

function encodeCloudJpeg(canvas: HTMLCanvasElement): string | null {
  const scaled = document.createElement('canvas');
  const ctx = scaled.getContext('2d');
  if (!ctx) return null;

  for (const scale of [0.75, 0.6, 0.48]) {
    scaled.width = Math.round(canvas.width * scale);
    scaled.height = Math.round(canvas.height * scale);
    ctx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
    for (const quality of [0.82, 0.72, 0.62, 0.52]) {
      const candidate = scaled.toDataURL('image/jpeg', quality);
      if (candidate.length <= MENU_FIELD_LIMITS.mediaDataUrlMax) {
        return candidate;
      }
    }
  }
  return null;
}

export interface ComposeOriginalResult {
  pngDataUrl: string;
  cloudDataUrl: string | null;
}

export async function composeUpdatedOriginalImage(params: {
  settings: MenuSettingsData;
  items: MenuItemData[];
  resolvedLogoUrl: string;
}): Promise<ComposeOriginalResult> {
  const { settings, items, resolvedLogoUrl } = params;

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness warnings
    }
  }

  const baseImg = await loadImage(DEFAULT_MENU_IMAGE);
  const canvas = document.createElement('canvas');
  canvas.width = ORIGINAL_CANVAS_SIZE.width;
  canvas.height = ORIGINAL_CANVAS_SIZE.height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('تعذر إنشاء سياق الرسم في المتصفح.');
  }

  // 1. Start with exact 1752x2336 pixels of the original image
  ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);

  // 2. Main title patch (only if modified)
  if (settings.title.trim() !== DEFAULT_MENU_SETTINGS.title) {
    const grad = ctx.createRadialGradient(876, 68, 40, 876, 68, 360);
    grad.addColorStop(0, '#1b0817');
    grad.addColorStop(0.68, '#1b0817');
    grad.addColorStop(1, 'rgba(27, 8, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(460, 12, 832, 118);

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFontText(ctx, settings.title, 720, 48, '700', '"Amiri", serif');
    ctx.shadowColor = 'rgba(0,0,0,0.92)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = ORIGINAL_STYLE.titleColor;
    ctx.fillText(settings.title, 876, 68);
    ctx.restore();
  }

  // 3. Logo patch (only if custom logo uploaded/set)
  if (resolvedLogoUrl) {
    try {
      const logoImg = await loadImage(resolvedLogoUrl);
      const rad = ctx.createRadialGradient(872, 266, 30, 872, 266, 235);
      rad.addColorStop(0, '#1b0817');
      rad.addColorStop(0.62, '#1b0817');
      rad.addColorStop(1, 'rgba(27, 8, 23, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(610, 116, 524, 296);

      const targetH = Math.max(96, Math.min(275, settings.logoSize * 2.2));
      const ratio = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
      const targetW = Math.min(450, targetH * ratio);
      const drawH = targetW / Math.max(0.1, ratio);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 16;
      ctx.drawImage(logoImg, 872 - targetW / 2, 266 - drawH / 2, targetW, drawH);
      ctx.restore();
    } catch {
      // Keep original logo if custom URL cannot be loaded into canvas
    }
  }

  // 4. Section Banner Titles (only if modified)
  const bannerKeys: Array<Exclude<MenuSectionKey, 'easternMixed'>> = [
    'easternRight',
    'easternMiddle',
    'western',
    'tortes',
  ];
  for (const key of bannerKeys) {
    const curTitle = settings.sectionTitles[key].trim();
    const defTitle = DEFAULT_MENU_SETTINGS.sectionTitles[key];
    if (curTitle && curTitle !== defTitle) {
      const b = ORIGINAL_BANNER_GEOMETRY[key];
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(b.cx, b.cy, b.rx - 14, b.ry - 6, 0, 0, Math.PI * 2);
      ctx.clip();
      const bg = ctx.createLinearGradient(0, b.cy - b.ry, 0, b.cy + b.ry);
      bg.addColorStop(0, '#44183b');
      bg.addColorStop(0.5, '#33102b');
      bg.addColorStop(1, '#22091d');
      ctx.fillStyle = bg;
      ctx.fillRect(b.cx - b.rx, b.cy - b.ry, b.rx * 2, b.ry * 2);

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFontText(ctx, curTitle, (b.rx - 22) * 2, 31, '700', '"Cairo", sans-serif');
      ctx.fillStyle = ORIGINAL_STYLE.bannerTextColor;
      ctx.fillText(curTitle, b.cx, b.cy + 1);
      ctx.restore();
    }
  }

  // 5. Items across all 5 sections (surgical cell patch if in-place, column list redraw if reflow)
  const currentGrouped = groupItemsBySection(items);
  const defaultGrouped = groupItemsBySection(DEFAULT_MENU_ITEMS);
  const sections: MenuSectionKey[] = [
    'easternRight',
    'easternMiddle',
    'easternMixed',
    'western',
    'tortes',
  ];

  for (const sectionKey of sections) {
    const curList = currentGrouped[sectionKey];
    const defList = defaultGrouped[sectionKey];
    const geom = ORIGINAL_SECTION_GEOMETRY[sectionKey];
    const diff = analyzeSectionDiff(curList, defList);

    const priceCenterX = (geom.colLeft + geom.dividerX) / 2;
    const nameCenterX = (geom.dividerX + geom.colRight) / 2;
    const maxNameWidth = geom.colRight - geom.dividerX - 24;
    const maxPriceWidth = geom.dividerX - geom.colLeft - 14;

    if (diff.mode === 'unchanged') {
      continue;
    }

    if (diff.mode === 'in_place') {
      for (const idx of diff.changedIndices) {
        const curItem = curList[idx];
        const defItem = defList[idx];
        const centerY = geom.firstCenterY + idx * geom.rowPitch;
        const sampleY = Math.max(geom.listTop + 2, centerY - 20);

        if (curItem.name.trim() !== defItem.name.trim()) {
          const nameX1 = geom.dividerX + 4;
          const nameX2 = geom.colRight - 6;
          ctx.fillStyle = createHorizontalBgFill(ctx, nameX1, nameX2, sampleY);
          ctx.fillRect(nameX1, centerY - 19, nameX2 - nameX1, 38);

          ctx.save();
          ctx.direction = 'rtl';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          fitFontText(
            ctx,
            curItem.name,
            maxNameWidth,
            ORIGINAL_STYLE.itemBaseSize,
            ORIGINAL_STYLE.itemFontWeight,
            '"Cairo", sans-serif'
          );
          ctx.fillStyle = ORIGINAL_STYLE.itemTextColor;
          ctx.fillText(curItem.name, nameCenterX, centerY + 2);
          ctx.restore();
        }

        if (curItem.price !== defItem.price) {
          const priceStr = formatPrice(curItem.price);
          const priceX1 = geom.colLeft + 4;
          const priceX2 = geom.dividerX - 4;
          ctx.fillStyle = createHorizontalBgFill(ctx, priceX1, priceX2, sampleY);
          ctx.fillRect(priceX1, centerY - 19, priceX2 - priceX1, 38);

          ctx.save();
          ctx.direction = 'ltr';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          fitFontText(
            ctx,
            priceStr,
            maxPriceWidth,
            ORIGINAL_STYLE.priceBaseSize,
            ORIGINAL_STYLE.itemFontWeight,
            '"Cairo", sans-serif'
          );
          ctx.fillStyle = ORIGINAL_STYLE.itemTextColor;
          ctx.fillText(priceStr, priceCenterX, centerY + 2);
          ctx.restore();
        }
      }
      continue;
    }

    // Reflow mode (items added/deleted/reordered in this section)
    const sectionBg = createHorizontalBgFill(
      ctx,
      geom.colLeft + 6,
      geom.colRight - 6,
      geom.listTop + 26
    );
    ctx.fillStyle = sectionBg;
    ctx.fillRect(
      geom.colLeft + 3,
      geom.listTop,
      geom.colRight - geom.colLeft - 6,
      geom.listBottom - geom.listTop
    );

    // Redraw continuous vertical gold divider down the section
    ctx.fillStyle = 'rgba(200, 157, 60, 0.72)';
    ctx.fillRect(geom.dividerX - 0.5, geom.listTop, 1.5, geom.listBottom - geom.listTop);

    const metrics = computeDynamicRowMetrics(geom, curList.length);
    const scaleRatio = metrics.fontSize / 29;
    const nameBaseFont = Math.round(ORIGINAL_STYLE.itemBaseSize * scaleRatio);
    const priceBaseFont = Math.round(ORIGINAL_STYLE.priceBaseSize * scaleRatio);

    curList.forEach((item, idx) => {
      const centerY = metrics.yCenters[idx];

      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFontText(
        ctx,
        item.name,
        maxNameWidth,
        nameBaseFont,
        ORIGINAL_STYLE.itemFontWeight,
        '"Cairo", sans-serif'
      );
      ctx.fillStyle = ORIGINAL_STYLE.itemTextColor;
      ctx.fillText(item.name, nameCenterX, centerY + 2);
      ctx.restore();

      const priceStr = formatPrice(item.price);
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFontText(
        ctx,
        priceStr,
        maxPriceWidth,
        priceBaseFont,
        ORIGINAL_STYLE.itemFontWeight,
        '"Cairo", sans-serif'
      );
      ctx.fillStyle = ORIGINAL_STYLE.itemTextColor;
      ctx.fillText(priceStr, priceCenterX, centerY + 2);
      ctx.restore();
    });
  }

  // 6. Footer text patch (only if modified)
  if (settings.footerText.trim() !== DEFAULT_MENU_SETTINGS.footerText) {
    ctx.fillStyle = createHorizontalBgFill(ctx, 520, 1232, 2236, '#1b0b0a');
    ctx.fillRect(520, 2206, 712, 54);

    if (settings.footerText.trim()) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFontText(
        ctx,
        settings.footerText,
        680,
        34,
        '600',
        '"Playfair Display", "Amiri", serif',
        'italic'
      );
      ctx.fillStyle = ORIGINAL_STYLE.footerColor;
      ctx.fillText(settings.footerText, 876, 2235);
      ctx.restore();
    }
  }

  // 7. Phone patch (only if modified)
  if (settings.phone.trim() !== DEFAULT_MENU_SETTINGS.phone) {
    ctx.fillStyle = createHorizontalBgFill(ctx, 580, 1172, 2288, '#1b0b0a');
    ctx.fillRect(580, 2262, 592, 54);

    if (settings.phone.trim()) {
      const label = `☎ ${settings.phone.trim()}`;
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFontText(ctx, label, 520, 32, '600', '"Cairo", sans-serif');
      ctx.fillStyle = ORIGINAL_STYLE.footerColor;
      ctx.fillText(label, 876, 2289);
      ctx.restore();
    }
  }

  const pngDataUrl = canvas.toDataURL('image/png');
  const cloudDataUrl = encodeCloudJpeg(canvas);
  return { pngDataUrl, cloudDataUrl };
}

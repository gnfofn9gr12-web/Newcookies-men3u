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
  width: 1824,
  height: 2234,
} as const;

export const ORIGINAL_SECTION_GEOMETRY: Record<MenuSectionKey, SectionBoxGeometry> = {
  easternRight: {
    colLeft: 1166,
    dividerX: 1290,
    colRight: 1642,
    listTop: 564,
    listBottom: 1826,
    firstCenterY: 589.5,
    rowPitch: 32.73,
  },
  easternMiddle: {
    colLeft: 672,
    dividerX: 796,
    colRight: 1148,
    listTop: 604,
    listBottom: 1306,
    firstCenterY: 627.5,
    rowPitch: 32.7,
  },
  easternMixed: {
    colLeft: 672,
    dividerX: 796,
    colRight: 1148,
    listTop: 1326,
    listBottom: 1545,
    firstCenterY: 1349,
    rowPitch: 32.6,
  },
  western: {
    colLeft: 178,
    dividerX: 302,
    colRight: 654,
    listTop: 564,
    listBottom: 1334,
    firstCenterY: 590,
    rowPitch: 32.73,
  },
  tortes: {
    colLeft: 178,
    dividerX: 302,
    colRight: 654,
    listTop: 1436,
    listBottom: 1840,
    firstCenterY: 1458,
    rowPitch: 32.77,
  },
};

export const ORIGINAL_BANNER_GEOMETRY: Record<
  Exclude<MenuSectionKey, 'easternMixed'>,
  BannerGeometry
> = {
  easternRight: { cx: 1404, cy: 482, rx: 124, ry: 28 },
  easternMiddle: { cx: 910, cy: 529, rx: 130, ry: 25 },
  western: { cx: 416, cy: 482, rx: 116, ry: 28 },
  tortes: { cx: 416, cy: 1365, rx: 95, ry: 26 },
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
    return { rowPitch: geom.rowPitch, fontSize: 24, yCenters: [] };
  }

  const availableHeight = Math.max(80, geom.listBottom - geom.listTop - 12);
  const topStart = geom.listTop + 8;
  const maxNaturalBottom = geom.firstCenterY + (itemCount - 1) * geom.rowPitch + 16;

  if (maxNaturalBottom <= geom.listBottom) {
    const yCenters = Array.from(
      { length: itemCount },
      (_, idx) => geom.firstCenterY + idx * geom.rowPitch
    );
    return { rowPitch: geom.rowPitch, fontSize: 24, yCenters };
  }

  const fittedPitch = Math.max(16, Math.min(geom.rowPitch, availableHeight / itemCount));
  const fittedFont = Math.max(14, Math.min(24, Math.floor(fittedPitch * 0.72)));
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
  itemTextColor: '#1e1108',
  itemFontWeight: '700',
  itemBaseSize: 23,
  priceBaseSize: 24,
  titleColor: '#231207',
  bannerTextColor: '#1e1108',
  footerColor: '#1e1108',
} as const;

function clampCanvasCoord(val: number, max: number): number {
  return Math.max(0, Math.min(max - 1, Math.round(val)));
}

function sampleCleanBgRgb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fallback = '#fbf7ec'
): string {
  try {
    const cx = clampCanvasCoord(x, ORIGINAL_CANVAS_SIZE.width);
    const cy = clampCanvasCoord(y, ORIGINAL_CANVAS_SIZE.height);
    let bestLum = -1;
    let bestRgb = fallback;

    for (let dy = -2; dy <= 2; dy += 2) {
      const sy = clampCanvasCoord(cy + dy, ORIGINAL_CANVAS_SIZE.height);
      const px = ctx.getImageData(cx, sy, 1, 1).data;
      const lum = px[0] + px[1] + px[2];
      if (lum > bestLum) {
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
  fallback = '#fbf7ec'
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

  // 1. Start with exact 1824x2234 pixels of the original image
  ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);

  // 2. Main title patch (only if modified)
  if (settings.title.trim() !== DEFAULT_MENU_SETTINGS.title) {
    ctx.fillStyle = createHorizontalBgFill(ctx, 696, 1118, 160, '#cda661');
    ctx.fillRect(712, 127, 400, 68);

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFontText(ctx, settings.title, 390, 42, '700', '"Amiri", serif');
    ctx.fillStyle = ORIGINAL_STYLE.titleColor;
    ctx.fillText(settings.title, 910, 160);
    ctx.restore();
  }

  // 3. Logo patch (only if custom logo uploaded/set)
  if (resolvedLogoUrl) {
    try {
      const logoImg = await loadImage(resolvedLogoUrl);
      const rad = ctx.createRadialGradient(910, 360, 40, 910, 360, 235);
      rad.addColorStop(0, '#fbf4e4');
      rad.addColorStop(0.68, '#faf2df');
      rad.addColorStop(1, 'rgba(251, 244, 228, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(675, 225, 470, 248);

      const targetH = Math.max(88, Math.min(220, settings.logoSize * 1.9));
      const ratio = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
      const targetW = Math.min(390, targetH * ratio);
      const drawH = targetW / Math.max(0.1, ratio);
      ctx.save();
      ctx.drawImage(logoImg, 910 - targetW / 2, 360 - drawH / 2, targetW, drawH);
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
      ctx.ellipse(b.cx, b.cy, b.rx - 12, b.ry - 5, 0, 0, Math.PI * 2);
      ctx.clip();
      const bg = ctx.createLinearGradient(0, b.cy - b.ry, 0, b.cy + b.ry);
      bg.addColorStop(0, '#dec082');
      bg.addColorStop(0.5, '#cba458');
      bg.addColorStop(1, '#ae8437');
      ctx.fillStyle = bg;
      ctx.fillRect(b.cx - b.rx, b.cy - b.ry, b.rx * 2, b.ry * 2);

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFontText(ctx, curTitle, (b.rx - 18) * 2, 26, '700', '"Cairo", sans-serif');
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
    const nameRightX = geom.colRight - 22;
    const maxNameWidth = geom.colRight - geom.dividerX - 30;
    const maxPriceWidth = geom.dividerX - geom.colLeft - 14;

    if (diff.mode === 'unchanged') {
      continue;
    }

    if (diff.mode === 'in_place') {
      for (const idx of diff.changedIndices) {
        const curItem = curList[idx];
        const defItem = defList[idx];
        const centerY = geom.firstCenterY + idx * geom.rowPitch;
        const sampleY = Math.max(geom.listTop + 2, centerY - 15);

        if (curItem.name.trim() !== defItem.name.trim()) {
          const nameX1 = geom.dividerX + 4;
          const nameX2 = geom.colRight - 6;
          ctx.fillStyle = createHorizontalBgFill(ctx, nameX1, nameX2, sampleY);
          ctx.fillRect(nameX1, centerY - 15, nameX2 - nameX1, 30);

          ctx.save();
          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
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
          ctx.fillText(curItem.name, nameRightX, centerY + 1);
          ctx.restore();
        }

        if (curItem.price !== defItem.price) {
          const priceStr = formatPrice(curItem.price);
          const priceX1 = geom.colLeft + 4;
          const priceX2 = geom.dividerX - 4;
          ctx.fillStyle = createHorizontalBgFill(ctx, priceX1, priceX2, sampleY);
          ctx.fillRect(priceX1, centerY - 15, priceX2 - priceX1, 30);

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
          ctx.fillText(priceStr, priceCenterX, centerY + 1);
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
      geom.listTop + 20
    );
    ctx.fillStyle = sectionBg;
    ctx.fillRect(
      geom.colLeft + 3,
      geom.listTop,
      geom.colRight - geom.colLeft - 6,
      geom.listBottom - geom.listTop
    );

    // Redraw continuous vertical gold divider down the section
    ctx.fillStyle = 'rgba(185, 145, 68, 0.72)';
    ctx.fillRect(geom.dividerX - 0.5, geom.listTop, 1.5, geom.listBottom - geom.listTop);

    const metrics = computeDynamicRowMetrics(geom, curList.length);
    const scaleRatio = metrics.fontSize / 24;
    const nameBaseFont = Math.round(ORIGINAL_STYLE.itemBaseSize * scaleRatio);
    const priceBaseFont = Math.round(ORIGINAL_STYLE.priceBaseSize * scaleRatio);

    curList.forEach((item, idx) => {
      const centerY = metrics.yCenters[idx];

      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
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
      ctx.fillText(item.name, nameRightX, centerY + 1);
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
      ctx.fillText(priceStr, priceCenterX, centerY + 1);
      ctx.restore();
    });
  }

  // 6. Footer text patch (only if modified)
  if (settings.footerText.trim() !== DEFAULT_MENU_SETTINGS.footerText) {
    ctx.fillStyle = createHorizontalBgFill(ctx, 560, 1260, 1891, '#f8f2e2');
    ctx.fillRect(560, 1868, 700, 44);

    if (settings.footerText.trim()) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFontText(
        ctx,
        settings.footerText,
        660,
        29,
        '600',
        '"Playfair Display", "Amiri", serif',
        'italic'
      );
      ctx.fillStyle = ORIGINAL_STYLE.footerColor;
      ctx.fillText(settings.footerText, 910, 1891);
      ctx.restore();
    }
  }

  // 7. Phone patch (only if modified)
  if (settings.phone.trim() !== DEFAULT_MENU_SETTINGS.phone) {
    ctx.fillStyle = createHorizontalBgFill(ctx, 610, 1210, 1942, '#f8f2e2');
    ctx.fillRect(610, 1918, 600, 46);

    if (settings.phone.trim()) {
      const label = `☎ ${settings.phone.trim()}`;
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFontText(ctx, label, 520, 28, '700', '"Cairo", sans-serif');
      ctx.fillStyle = ORIGINAL_STYLE.footerColor;
      ctx.fillText(label, 910, 1942);
      ctx.restore();
    }
  }

  const pngDataUrl = canvas.toDataURL('image/png');
  const cloudDataUrl = encodeCloudJpeg(canvas);
  return { pngDataUrl, cloudDataUrl };
}

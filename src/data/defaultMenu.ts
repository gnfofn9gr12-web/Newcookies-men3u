import type {
  BackgroundMode,
  MenuItemData,
  MenuSectionKey,
  MenuSettingsData,
  SectionMeta,
  SectionTitles,
} from '../types/menu';

export const DEFAULT_MENU_IMAGE =
  '/assets/aistudio/Gemini_Generated_Image_7b565f27d4a15b5c_1ae5537e.jpeg';

export const MENU_FIELD_LIMITS = {
  titleMax: 100,
  brandTopScriptMax: 40,
  brandMainTextMax: 60,
  footerTextMax: 120,
  phoneMax: 30,
  urlMax: 2000,
  sectionTitleMax: 60,
  itemNameMax: 80,
  priceMax: 1000000,
  logoSizeMin: 48,
  logoSizeMax: 180,
  overlayOpacityMin: 0,
  overlayOpacityMax: 90,
  mediaDataUrlMax: 350000,
} as const;

export const PHONE_REGEX = /^[0-9+\-\s]*$/;
export const VALID_SECTIONS: readonly MenuSectionKey[] = [
  'easternRight',
  'easternMiddle',
  'easternMixed',
  'western',
  'tortes',
];

export const SECTION_META: SectionMeta[] = [
  { key: 'easternRight', label: 'حلويات شرقية (العمود الأيمن)', column: 'right' },
  { key: 'easternMiddle', label: 'حلويات شرقية (العمود الأوسط)', column: 'middle' },
  { key: 'easternMixed', label: 'كيلو مشكل (العمود الأوسط)', column: 'middle' },
  { key: 'western', label: 'حلويات غربية (العمود الأيسر)', column: 'left' },
  { key: 'tortes', label: 'تورت (العمود الأيسر)', column: 'left' },
];

export const DEFAULT_SECTION_TITLES: SectionTitles = {
  easternRight: 'حلويات شرقية',
  easternMiddle: 'حلويات شرقية',
  easternMixed: 'كيلو مشكل',
  western: 'حلويات غربية',
  tortes: 'تورت',
};

export const DEFAULT_MENU_SETTINGS: MenuSettingsData = {
  title: 'قائمة أسعار حلواني كوكيز',
  brandTopScript: 'New',
  brandMainText: 'Cookies',
  footerText: 'New Cookies .. Since 2017 ..',
  phone: '01200051912',
  logoUrl: '',
  logoSize: 88,
  backgroundUrl: DEFAULT_MENU_IMAGE,
  backgroundMode: 'hero',
  overlayOpacity: 55,
  sectionTitles: { ...DEFAULT_SECTION_TITLES },
};

type RawSeedItem = [string, number, MenuSectionKey];

const RAW_SEED_ITEMS: RawSeedItem[] = [
  // Right Column: حلويات شرقية
  ['بسبوسة سادة', 120, 'easternRight'],
  ['بسبوسة مكسرات', 160, 'easternRight'],
  ['بسبوسة قشطة', 180, 'easternRight'],
  ['بسبوسة تركي كريمة', 160, 'easternRight'],
  ['بسبوسة تركي نوتيلا', 200, 'easternRight'],
  ['هريسة حليب سادة', 130, 'easternRight'],
  ['هريسة حليب مكسرات', 170, 'easternRight'],
  ['هريسة دفر', 160, 'easternRight'],
  ['بسيمة سادة', 210, 'easternRight'],
  ['بسيمة مكسرات', 250, 'easternRight'],
  ['عزيزية', 100, 'easternRight'],
  ['لينزا', 140, 'easternRight'],
  ['شهد الملكة مكسرات', 170, 'easternRight'],
  ['شكلة', 260, 'easternRight'],
  ['حبيبة كريز', 260, 'easternRight'],
  ['حبيبة سمسم', 260, 'easternRight'],
  ['جيرسي', 330, 'easternRight'],
  ['كنافة جوز هند وزبيب', 130, 'easternRight'],
  ['كنافة كريمة', 130, 'easternRight'],
  ['مدلعة كراميل', 200, 'easternRight'],
  ['مدلعة لوتس', 200, 'easternRight'],
  ['كنافة فادج', 200, 'easternRight'],
  ['كنافة فادج موز', 200, 'easternRight'],
  ['كنافة نوتيلا', 210, 'easternRight'],
  ['كنافة بستاشيو', 220, 'easternRight'],
  ['كنافة لوتس', 200, 'easternRight'],
  ['كنافة قشطة', 190, 'easternRight'],
  ['كنافة فاكهة', 190, 'easternRight'],
  ['كنافة مانجة', 200, 'easternRight'],
  ['كنافة تمر', 190, 'easternRight'],
  ['كنافة جيلي', 180, 'easternRight'],
  ['كنافة كورنيه', 200, 'easternRight'],
  ['كنافة عش كرسي', 180, 'easternRight'],
  ['كنافة عش بندق', 300, 'easternRight'],
  ['كنافة عش لوز', 300, 'easternRight'],
  ['كنافة عش نوتيلا/توفي/جناش', 230, 'easternRight'],
  ['كنافة سيجار سادة', 170, 'easternRight'],
  ['كنافة سيجار بندق', 470, 'easternRight'],

  // Middle Column: حلويات شرقية
  ['كنافة تركي شوكولاتة', 190, 'easternMiddle'],
  ['كنافة تركي لوز', 450, 'easternMiddle'],
  ['كنافة تركي بندق', 520, 'easternMiddle'],
  ['كنافة بصمة عجوة', 180, 'easternMiddle'],
  ['كنافة بصمة سوداني', 190, 'easternMiddle'],
  ['كنافة بصمة بندق', 410, 'easternMiddle'],
  ['كنافة بصمة لوز', 410, 'easternMiddle'],
  ['كنافة بورمة سوداني', 190, 'easternMiddle'],
  ['كنافة بورمة بندق', 480, 'easternMiddle'],
  ['كنافة بورمة لوز', 400, 'easternMiddle'],
  ['جلاش روتانا', 130, 'easternMiddle'],
  ['جلاش حشو', 150, 'easternMiddle'],
  ['جلاش كريمة', 150, 'easternMiddle'],
  ['بقلاوة سوداني', 190, 'easternMiddle'],
  ['بقلاوة بندق', 300, 'easternMiddle'],
  ['بقلاوة لوز', 300, 'easternMiddle'],
  ['بقلاوة ميلك كريمة', 160, 'easternMiddle'],
  ['بقلاوة ميلك مكسرات', 190, 'easternMiddle'],
  ['بلح الشام', 120, 'easternMiddle'],
  ['بلح الشام قشطة', 160, 'easternMiddle'],
  ['بلح الشام نوتيلا', 170, 'easternMiddle'],

  // Middle Column Bottom: كيلو مشكل
  ['كيلو مشكل طري', 160, 'easternMixed'],
  ['كيلو مشكل طري لوكس', 170, 'easternMixed'],
  ['كيلو مشكل شرقي', 210, 'easternMixed'],
  ['كيلو مشكل شرقي لوكس', 260, 'easternMixed'],
  ['كيلو مشكل شرقي مكسرات', 370, 'easternMixed'],
  ['كيلو مشكل فريشات', 200, 'easternMixed'],

  // Left Column Top: حلويات غربية
  ['جاتوه لوكس', 15, 'western'],
  ['جاتوه سوبر لوكس', 18, 'western'],
  ['جاتوه سبيشيال', 35, 'western'],
  ['هولز/ سويس رول', 25, 'western'],
  ['بلاك فورست', 25, 'western'],
  ['اكلير', 25, 'western'],
  ['تارت', 30, 'western'],
  ['كاس ترايفل', 17, 'western'],
  ['قطعة تشيز كيك', 38, 'western'],
  ['قطعة فادج', 45, 'western'],
  ['قطعة ريد فيلفيت', 45, 'western'],
  ['قطعة سلايس لوتس', 45, 'western'],
  ['ديسباسيتو', 70, 'western'],
  ['طاجن نوتيلا', 65, 'western'],
  ['مولتن كيك', 60, 'western'],
  ['دوناتس', 30, 'western'],
  ['سينابون', 35, 'western'],
  ['ميجا كيك', 40, 'western'],
  ['ماجنم ميكس', 40, 'western'],
  ['قشطوطة', 55, 'western'],
  ['موس فاكهة', 50, 'western'],
  ['شوكو نوتيلا', 50, 'western'],
  ['ميني مانجو', 50, 'western'],

  // Left Column Bottom: تورت
  ['تورتة مقاس 20', 225, 'tortes'],
  ['تورتة مقاس 22', 265, 'tortes'],
  ['تورتة مدورة وسط', 310, 'tortes'],
  ['تورتة مدورة كبيرة', 385, 'tortes'],
  ['تورتة قلب وسط', 310, 'tortes'],
  ['تورتة قلب كبير', 410, 'tortes'],
  ['تورتة فادج', 450, 'tortes'],
  ['تورتة 25X25', 450, 'tortes'],
  ['تورتة 30X30', 570, 'tortes'],
  ['تورتة 40X30', 770, 'tortes'],
  ['تورتة 40X40', 940, 'tortes'],
  ['تورتة 60X40', 1350, 'tortes'],
];

const sectionCounters: Record<MenuSectionKey, number> = {
  easternRight: 0,
  easternMiddle: 0,
  easternMixed: 0,
  western: 0,
  tortes: 0,
};

export const DEFAULT_MENU_ITEMS: MenuItemData[] = RAW_SEED_ITEMS.map(
  ([name, price, section], index) => {
    sectionCounters[section] += 1;
    return {
      id: `item_${String(index + 1).padStart(3, '0')}`,
      name,
      price,
      section,
      sortOrder: sectionCounters[section],
    };
  }
);

export function formatPrice(price: number): string {
  if (!Number.isFinite(price)) return '0';
  return Math.round(price).toLocaleString('en-US');
}

export function parsePriceInput(raw: string | number): number | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0 || raw > MENU_FIELD_LIMITS.priceMax) return null;
    return Math.round(raw * 100) / 100;
  }
  const normalized = raw
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[,،\s]/g, '')
    .trim();
  if (!normalized || !/^\d+(\.\d+)?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > MENU_FIELD_LIMITS.priceMax) {
    return null;
  }
  return Math.round(parsed * 100) / 100;
}

export function parseSortOrderInput(raw: string | number): number | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 1 || raw > 10000) return null;
    return Math.round(raw);
  }
  const normalized = raw
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\s,،]/g, '')
    .trim();
  if (!normalized || !/^\d+$/.test(normalized)) return null;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 10000) return null;
  return parsed;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeMenuItemInput(input: {
  name: string;
  price: string | number;
  section: MenuSectionKey;
  sortOrder?: string | number;
}): { ok: true; data: Omit<MenuItemData, 'id'> } | { ok: false; error: string } {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, error: 'يرجى إدخال اسم الصنف.' };
  }
  if (name.length > MENU_FIELD_LIMITS.itemNameMax) {
    return {
      ok: false,
      error: `اسم الصنف يجب ألا يتجاوز ${MENU_FIELD_LIMITS.itemNameMax} حرفاً.`,
    };
  }

  const price = parsePriceInput(input.price);
  if (price === null) {
    return { ok: false, error: 'يرجى إدخال سعر صحيح (رقم موجب).' };
  }

  if (!VALID_SECTIONS.includes(input.section)) {
    return { ok: false, error: 'القسم المختار غير صالح.' };
  }

  let sortOrder = 1;
  if (input.sortOrder !== undefined) {
    if (typeof input.sortOrder === 'string') {
      const parsedOrder = parseSortOrderInput(input.sortOrder);
      if (parsedOrder === null) {
        return { ok: false, error: 'يرجى إدخال رقم ترتيب صحيح (يبدأ من 1).' };
      }
      sortOrder = parsedOrder;
    } else {
      sortOrder = clampNumber(Math.round(input.sortOrder), 0, 10000);
    }
  }

  return {
    ok: true,
    data: {
      name,
      price,
      section: input.section,
      sortOrder,
    },
  };
}

export function sanitizeMenuSettingsInput(
  input: MenuSettingsData
): { ok: true; data: MenuSettingsData } | { ok: false; error: string } {
  const title = input.title.trim();
  if (!title) {
    return { ok: false, error: 'يرجى إدخال عنوان المنيو.' };
  }

  const phone = input.phone.trim();
  if (!PHONE_REGEX.test(phone)) {
    return { ok: false, error: 'رقم الهاتف يجب أن يحتوي على أرقام أو + أو - فقط.' };
  }

  const cleanSection = (val: string, fallback: string) =>
    val.trim().slice(0, MENU_FIELD_LIMITS.sectionTitleMax) || fallback;

  const backgroundMode: BackgroundMode =
    input.backgroundMode === 'full' ? 'full' : 'hero';

  return {
    ok: true,
    data: {
      title: title.slice(0, MENU_FIELD_LIMITS.titleMax),
      brandTopScript: input.brandTopScript
        .trim()
        .slice(0, MENU_FIELD_LIMITS.brandTopScriptMax),
      brandMainText: input.brandMainText
        .trim()
        .slice(0, MENU_FIELD_LIMITS.brandMainTextMax),
      footerText: input.footerText.trim().slice(0, MENU_FIELD_LIMITS.footerTextMax),
      phone: phone.slice(0, MENU_FIELD_LIMITS.phoneMax),
      logoUrl: input.logoUrl.trim().slice(0, MENU_FIELD_LIMITS.urlMax),
      logoSize: clampNumber(
        Math.round(input.logoSize),
        MENU_FIELD_LIMITS.logoSizeMin,
        MENU_FIELD_LIMITS.logoSizeMax
      ),
      backgroundUrl: input.backgroundUrl.trim().slice(0, MENU_FIELD_LIMITS.urlMax),
      backgroundMode,
      overlayOpacity: clampNumber(
        Math.round(input.overlayOpacity),
        MENU_FIELD_LIMITS.overlayOpacityMin,
        MENU_FIELD_LIMITS.overlayOpacityMax
      ),
      sectionTitles: {
        easternRight: cleanSection(
          input.sectionTitles.easternRight,
          DEFAULT_SECTION_TITLES.easternRight
        ),
        easternMiddle: cleanSection(
          input.sectionTitles.easternMiddle,
          DEFAULT_SECTION_TITLES.easternMiddle
        ),
        easternMixed: cleanSection(
          input.sectionTitles.easternMixed,
          DEFAULT_SECTION_TITLES.easternMixed
        ),
        western: cleanSection(
          input.sectionTitles.western,
          DEFAULT_SECTION_TITLES.western
        ),
        tortes: cleanSection(
          input.sectionTitles.tortes,
          DEFAULT_SECTION_TITLES.tortes
        ),
      },
    },
  };
}

export function groupItemsBySection(
  items: MenuItemData[]
): Record<MenuSectionKey, MenuItemData[]> {
  const grouped: Record<MenuSectionKey, MenuItemData[]> = {
    easternRight: [],
    easternMiddle: [],
    easternMixed: [],
    western: [],
    tortes: [],
  };

  const sorted = [...items].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const item of sorted) {
    if (grouped[item.section]) {
      grouped[item.section].push(item);
    }
  }
  return grouped;
}

export function applyItemOrderUpdate(
  allItems: MenuItemData[],
  nextItem: MenuItemData
): { nextItems: MenuItemData[]; changedItems: MenuItemData[] } {
  const existingItem = allItems.find((item) => item.id === nextItem.id);

  // Fast path: editing only name or price without changing section or sortOrder
  if (
    existingItem &&
    existingItem.section === nextItem.section &&
    existingItem.sortOrder === nextItem.sortOrder
  ) {
    return {
      nextItems: allItems.map((item) => (item.id === nextItem.id ? nextItem : item)),
      changedItems: [nextItem],
    };
  }

  const previousById = new Map(allItems.map((item) => [item.id, item]));
  const updatedById = new Map<string, MenuItemData>();

  const targetOthers = allItems
    .filter((item) => item.section === nextItem.section && item.id !== nextItem.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const insertIndex =
    clampNumber(Math.round(nextItem.sortOrder), 1, targetOthers.length + 1) - 1;
  const reorderedTarget = [...targetOthers];
  reorderedTarget.splice(insertIndex, 0, nextItem);

  reorderedTarget.forEach((item, idx) => {
    updatedById.set(item.id, { ...item, sortOrder: idx + 1 });
  });

  if (existingItem && existingItem.section !== nextItem.section) {
    const sourceRemaining = allItems
      .filter((item) => item.section === existingItem.section && item.id !== nextItem.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    sourceRemaining.forEach((item, idx) => {
      updatedById.set(item.id, { ...item, sortOrder: idx + 1 });
    });
  }

  const nextItems = allItems
    .filter((item) => item.id !== nextItem.id)
    .map((item) => updatedById.get(item.id) ?? item);

  const insertedItem = updatedById.get(nextItem.id) ?? nextItem;
  nextItems.push(insertedItem);

  const changedItems: MenuItemData[] = [];
  for (const [id, updated] of updatedById.entries()) {
    const prev = previousById.get(id);
    if (
      !prev ||
      prev.name !== updated.name ||
      prev.price !== updated.price ||
      prev.section !== updated.section ||
      prev.sortOrder !== updated.sortOrder
    ) {
      changedItems.push(updated);
    }
  }

  return { nextItems, changedItems };
}

export function normalizeLegacyTenStepSortOrders(items: MenuItemData[]): MenuItemData[] {
  if (items.length < 5) return items;
  const allLegacyTens = items.every(
    (item) => Number.isFinite(item.sortOrder) && item.sortOrder >= 10 && item.sortOrder % 10 === 0
  );
  if (!allLegacyTens) return items;

  const counters: Record<MenuSectionKey, number> = {
    easternRight: 0,
    easternMiddle: 0,
    easternMixed: 0,
    western: 0,
    tortes: 0,
  };

  return [...items]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item) => {
      counters[item.section] += 1;
      return {
        ...item,
        sortOrder: counters[item.section],
      };
    });
}

export function generateItemId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `item_${Date.now().toString(36)}_${rand}`;
}

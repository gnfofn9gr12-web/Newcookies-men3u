import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MENU_ITEMS,
  DEFAULT_MENU_SETTINGS,
  applyItemOrderUpdate,
  formatPrice,
  generateItemId,
  groupItemsBySection,
  normalizeLegacyTenStepSortOrders,
  parsePriceInput,
  parseSortOrderInput,
  sanitizeMenuItemInput,
  sanitizeMenuSettingsInput,
} from './defaultMenu';

test('default seed menu contains all 5 sections, 100 items, and 1-based per-section sortOrder', () => {
  const grouped = groupItemsBySection(DEFAULT_MENU_ITEMS);
  assert.equal(grouped.easternRight.length, 38);
  assert.equal(grouped.easternMiddle.length, 21);
  assert.equal(grouped.easternMixed.length, 6);
  assert.equal(grouped.western.length, 23);
  assert.equal(grouped.tortes.length, 12);

  assert.equal(grouped.easternRight[0]?.name, 'بسبوسة سادة');
  assert.equal(grouped.easternRight[0]?.sortOrder, 1);
  assert.equal(grouped.easternRight[1]?.name, 'بسبوسة مكسرات');
  assert.equal(grouped.easternRight[1]?.sortOrder, 2);
  assert.equal(grouped.easternMiddle[0]?.sortOrder, 1);
  assert.equal(grouped.western[0]?.sortOrder, 1);
  assert.equal(grouped.tortes[0]?.sortOrder, 1);
});

test('parsePriceInput and parseSortOrderInput handle Arabic numerals and reject invalid inputs', () => {
  assert.equal(parsePriceInput('1,350'), 1350);
  assert.equal(parsePriceInput('٢٥٠'), 250);
  assert.equal(parsePriceInput('-15'), null);
  assert.equal(parsePriceInput('abc'), null);
  assert.equal(formatPrice(1350), '1,350');

  assert.equal(parseSortOrderInput('1'), 1);
  assert.equal(parseSortOrderInput('٢'), 2);
  assert.equal(parseSortOrderInput('0'), null);
  assert.equal(parseSortOrderInput(''), null);
});

test('applyItemOrderUpdate moves item cleanly and renumbers 1..N without extra zeros', () => {
  const sample = DEFAULT_MENU_ITEMS.slice(0, 4);
  const thirdAsFirst = { ...sample[2], sortOrder: 1 };
  const { nextItems, changedItems } = applyItemOrderUpdate(sample, thirdAsFirst);
  const grouped = groupItemsBySection(nextItems);
  assert.deepEqual(
    grouped.easternRight.map((item) => [item.name, item.sortOrder]),
    [
      ['بسبوسة قشطة', 1],
      ['بسبوسة سادة', 2],
      ['بسبوسة مكسرات', 3],
      ['بسبوسة تركي كريمة', 4],
    ]
  );
  assert.equal(changedItems.length, 3);
});

test('normalizeLegacyTenStepSortOrders converts old x10 seeded cloud items to 1..N per section', () => {
  const legacyItems = DEFAULT_MENU_ITEMS.slice(0, 6).map((item, idx) => ({
    ...item,
    sortOrder: (idx + 1) * 10,
  }));
  const normalized = normalizeLegacyTenStepSortOrders(legacyItems);
  assert.deepEqual(
    normalized.map((item) => item.sortOrder),
    [1, 2, 3, 4, 5, 6]
  );
  // Already 1-based items are left untouched
  assert.deepEqual(normalizeLegacyTenStepSortOrders(DEFAULT_MENU_ITEMS), DEFAULT_MENU_ITEMS);
});

test('sanitizeMenuItemInput enforces non-empty name and valid bounds', () => {
  const emptyRes = sanitizeMenuItemInput({
    name: '   ',
    price: '120',
    section: 'easternRight',
  });
  assert.equal(emptyRes.ok, false);

  const validRes = sanitizeMenuItemInput({
    name: '  كنافة كراميل  ',
    price: '240',
    section: 'easternRight',
    sortOrder: '45',
  });
  assert.equal(validRes.ok, true);
  if (validRes.ok) {
    assert.equal(validRes.data.name, 'كنافة كراميل');
    assert.equal(validRes.data.price, 240);
    assert.equal(validRes.data.sortOrder, 45);
  }
});

test('sanitizeMenuSettingsInput validates phone regex and clamps numeric sliders', () => {
  const badPhone = sanitizeMenuSettingsInput({
    ...DEFAULT_MENU_SETTINGS,
    phone: '01200abc',
  });
  assert.equal(badPhone.ok, false);

  const clamped = sanitizeMenuSettingsInput({
    ...DEFAULT_MENU_SETTINGS,
    logoSize: 999,
    overlayOpacity: -10,
  });
  assert.equal(clamped.ok, true);
  if (clamped.ok) {
    assert.equal(clamped.data.logoSize, 180);
    assert.equal(clamped.data.overlayOpacity, 0);
  }
});

test('generateItemId satisfies Firestore ID regex', () => {
  const id = generateItemId();
  assert.match(id, /^[a-zA-Z0-9_-]+$/);
});

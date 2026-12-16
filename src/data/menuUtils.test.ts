import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MENU_ITEMS,
  DEFAULT_MENU_SETTINGS,
  formatPrice,
  generateItemId,
  groupItemsBySection,
  parsePriceInput,
  sanitizeMenuItemInput,
  sanitizeMenuSettingsInput,
} from './defaultMenu';

test('default seed menu contains all 5 sections and 100+ items', () => {
  const grouped = groupItemsBySection(DEFAULT_MENU_ITEMS);
  assert.equal(grouped.easternRight.length, 38);
  assert.equal(grouped.easternMiddle.length, 21);
  assert.equal(grouped.easternMixed.length, 6);
  assert.equal(grouped.western.length, 23);
  assert.equal(grouped.tortes.length, 12);
});

test('parsePriceInput handles Arabic numerals, commas, and rejects negative values', () => {
  assert.equal(parsePriceInput('1,350'), 1350);
  assert.equal(parsePriceInput('٢٥٠'), 250);
  assert.equal(parsePriceInput('-15'), null);
  assert.equal(parsePriceInput('abc'), null);
  assert.equal(formatPrice(1350), '1,350');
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
    sortOrder: 45,
  });
  assert.equal(validRes.ok, true);
  if (validRes.ok) {
    assert.equal(validRes.data.name, 'كنافة كراميل');
    assert.equal(validRes.data.price, 240);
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

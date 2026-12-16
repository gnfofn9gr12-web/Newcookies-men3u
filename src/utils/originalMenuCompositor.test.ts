import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MENU_ITEMS, groupItemsBySection } from '../data/defaultMenu';
import {
  ORIGINAL_CANVAS_SIZE,
  ORIGINAL_SECTION_GEOMETRY,
  analyzeSectionDiff,
  computeDynamicRowMetrics,
} from './originalMenuCompositor';

test('analyzeSectionDiff detects unchanged, in-place, and reflow edits accurately', () => {
  const defaultGrouped = groupItemsBySection(DEFAULT_MENU_ITEMS);
  const baseRight = defaultGrouped.easternRight;

  // 1) Unchanged
  assert.deepEqual(analyzeSectionDiff(baseRight, baseRight), {
    mode: 'unchanged',
    changedIndices: [],
  });

  // 2) Single price edit -> surgical in-place patch
  const priceEdited = baseRight.map((item, idx) =>
    idx === 0 ? { ...item, price: 135 } : item
  );
  assert.deepEqual(analyzeSectionDiff(priceEdited, baseRight), {
    mode: 'in_place',
    changedIndices: [0],
  });

  // 3) Added item -> reflow mode for that section
  const withAdded = [
    ...baseRight,
    {
      id: 'item_new_1',
      name: 'كنافة كراميل',
      price: 220,
      section: 'easternRight' as const,
      sortOrder: 999,
    },
  ];
  assert.deepEqual(analyzeSectionDiff(withAdded, baseRight), {
    mode: 'reflow',
    changedIndices: [],
  });
});

test('computeDynamicRowMetrics keeps overflowed items inside listBottom bounds', () => {
  const geom = ORIGINAL_SECTION_GEOMETRY.tortes;
  const metrics = computeDynamicRowMetrics(geom, 18);
  assert.equal(metrics.yCenters.length, 18);
  assert.ok(metrics.yCenters[metrics.yCenters.length - 1] < geom.listBottom);
  assert.ok(metrics.fontSize >= 14 && metrics.fontSize <= 29);
});

test('original geometry stays inside 1752x2336 canvas bounds', () => {
  for (const geom of Object.values(ORIGINAL_SECTION_GEOMETRY)) {
    assert.ok(geom.colLeft < geom.dividerX && geom.dividerX < geom.colRight);
    assert.ok(geom.colRight < ORIGINAL_CANVAS_SIZE.width);
    assert.ok(geom.listTop < geom.listBottom && geom.listBottom < ORIGINAL_CANVAS_SIZE.height);
  }
});

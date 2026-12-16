import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');

test('rules enforce version 2 and global deny catch-all', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/);
});

test('rules enforce email_verified == true and admin identity check', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /gnfofn9gr12@gmail\.com/);
});

test('rules enforce validation helpers, size bounds, and request.time', () => {
  assert.match(rulesContent, /function isValidId\(id\)/);
  assert.match(rulesContent, /function isValidMenuSettings\(data\)/);
  assert.match(rulesContent, /function isValidMenuItem\(data\)/);
  assert.match(rulesContent, /function isValidMenuMedia\(data\)/);
  assert.match(rulesContent, /data\.updatedAt == request\.time/);
  assert.match(rulesContent, /data\.dataUrl\.size\(\) <= 350000/);
});

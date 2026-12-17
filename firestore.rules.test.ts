import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');

test('rules enforce version 2 and global deny catch-all', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/);
});

test('rules enforce signed-in admin identity check without requiring email_verified', () => {
  assert.match(rulesContent, /function isAdmin\(\)/);
  assert.match(rulesContent, /gnfofn9gr12@gmail\.com/);
  assert.doesNotMatch(rulesContent, /email_verified == true/);
});

test('rules enforce validation helpers, size bounds, and request.time', () => {
  assert.match(rulesContent, /function isValidId\(id\)/);
  assert.match(rulesContent, /function isValidEmailKey\(emailKey\)/);
  assert.match(rulesContent, /match \/adminInvites\/\{emailKey\}/);
  assert.match(rulesContent, /function isValidMenuSettings\(data\)/);
  assert.match(rulesContent, /function isValidMenuItem\(data\)/);
  assert.match(rulesContent, /function isValidMenuMedia\(data\)/);
  assert.match(rulesContent, /data\.updatedAt == request\.time/);
  assert.match(rulesContent, /data\.dataUrl\.size\(\) <= 350000/);
});

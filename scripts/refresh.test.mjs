import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderErrorsMarkdown, updateReadmeContent, validateRules } from './refresh.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('all 6 rule files stay in sync across Clash YAML, Surge/Shadowrocket list, and Sing-box JSON', () => {
  validateRules(ROOT);
});

test('error lookup README rendering covers all local catalog entries idempotently', () => {
  const catalog = JSON.parse(readFileSync(path.join(ROOT, 'data', 'error-codes.json'), 'utf8'));
  assert.ok(catalog.errors.length >= 55, `expected >= 55 error entries, got ${catalog.errors.length}`);
  const rendered = renderErrorsMarkdown(catalog);
  assert.match(rendered, /400 Invalid signature in thinking block/);
  assert.match(rendered, /OR-CCSEH-21/);
  assert.match(rendered, /Your workspace has been deactivated/);
  assert.match(rendered, /https:\/\/ping4u\.cc\/article\/error-claude-400-invalid-signature-thinking-block/);

  const readme = readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const once = updateReadmeContent(readme, catalog);
  const twice = updateReadmeContent(once, catalog);
  assert.equal(once, twice, 'README refresh must be idempotent');
});

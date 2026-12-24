#!/usr/bin/env node
/**
 * Zero-dependency refresher & rule validator for ai-split-tunnel-and-antiban-kit.
 * Primary source: https://ping4u.cc/errors/index.json
 * Local fallback: data/error-codes.json
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const README_PATH = path.join(ROOT, 'README.md');
const LOCAL_CATALOG_PATH = path.join(ROOT, 'data', 'error-codes.json');
const ERRORS_ENDPOINT =
  process.env.PING4U_ERRORS_URL || 'https://ping4u.cc/errors/index.json';
const SITE_ORIGIN = 'https://ping4u.cc';

const FORBIDDEN_IN_CORE = new Set([
  'stripe.com',
  'stripe.network',
  'challenges.cloudflare.com',
  'cloudflare.com',
  'google.com',
  'x.com',
]);

function parseClashDomains(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- DOMAIN-SUFFIX,'))
    .map((line) => line.slice('- DOMAIN-SUFFIX,'.length).trim());
}

function parseListDomains(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('DOMAIN-SUFFIX,'))
    .map((line) => line.slice('DOMAIN-SUFFIX,'.length).trim());
}

function parseSingBoxDomains(text) {
  const json = JSON.parse(text);
  assert.equal(json.version, 2, 'Sing-box rule_set must be version 2');
  assert.ok(Array.isArray(json.rules) && json.rules.length > 0, 'Sing-box rules must be non-empty');
  return json.rules.flatMap((r) => r.domain_suffix || []);
}

export function validateRules(rootDir = ROOT) {
  const rulesDir = path.join(rootDir, 'rules');
  for (const tier of ['ai-core', 'ai-billing-strict']) {
    const yamlDomains = parseClashDomains(readFileSync(path.join(rulesDir, `${tier}.yaml`), 'utf8'));
    const listDomains = parseListDomains(readFileSync(path.join(rulesDir, `${tier}.list`), 'utf8'));
    const singDomains = parseSingBoxDomains(
      readFileSync(path.join(rulesDir, `${tier}.sing-box.json`), 'utf8')
    );

    assert.ok(yamlDomains.length > 0, `${tier}.yaml must contain domains`);
    assert.deepEqual(yamlDomains, listDomains, `${tier}.yaml and ${tier}.list must match exactly`);
    assert.deepEqual(
      yamlDomains,
      singDomains,
      `${tier}.yaml and ${tier}.sing-box.json must match exactly`
    );

    if (tier === 'ai-core') {
      for (const domain of yamlDomains) {
        assert.ok(
          !FORBIDDEN_IN_CORE.has(domain),
          `Domain ${domain} must NOT be placed in always-on ai-core tier`
        );
      }
    }
  }
}

function escCell(s) {
  return String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function renderErrorsMarkdown(catalog) {
  const categories = Array.isArray(catalog?.categories) ? catalog.categories : [];
  const errors = Array.isArray(catalog?.errors) ? catalog.errors : [];
  assert.ok(errors.length > 0, 'Error catalog must contain entries');

  const lines = [
    `> 共收录 **${errors.length} 条** 高频 AI 报错（更新时间：\`${escCell(catalog.updated_at || '—')}\`），支持粘贴完整英文日志 1 秒在线诊断：**[打开 Ping4U AI 报错速查工具 →](${SITE_ORIGIN}/errors)**`,
    '',
  ];

  for (const cat of categories) {
    const items = errors.filter((e) => e.category === cat.id);
    if (!items.length) continue;
    lines.push(`### ${escCell(cat.label)}（${items.length} 条）`);
    lines.push('');
    lines.push('| 报错原串 / 代码 | 适用产品 | 是否封号 | 一句话定性与速修 | 详细排障页 |');
    lines.push('| :--- | :--- | :--- | :--- | :--- |');
    for (const item of items) {
      const href =
        typeof item.article_href === 'string' && item.article_href.startsWith('/')
          ? `${SITE_ORIGIN}${item.article_href}`
          : `${SITE_ORIGIN}/errors#err-${item.id}`;
      lines.push(
        `| \`${escCell(item.code)}\` | ${escCell(item.product_label)} | ${escCell(item.ban_status)} | ${escCell(item.short_desc)} | [查看实操 SOP →](${href}) |`
      );
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}

export function replaceMarkedSection(markdown, markerName, content) {
  const start = `<!-- ${markerName}:START -->`;
  const end = `<!-- ${markerName}:END -->`;
  const s = markdown.indexOf(start);
  const e = markdown.indexOf(end);
  if (s < 0 || e < 0 || e < s) {
    throw new Error(`Missing marker pair ${markerName} in README.md`);
  }
  return markdown.slice(0, s + start.length) + '\n' + content.trim() + '\n' + markdown.slice(e);
}

export function updateReadmeContent(readme, catalog) {
  return replaceMarkedSection(readme, 'AUTO-ERRORS', renderErrorsMarkdown(catalog));
}

async function loadCatalog(offline) {
  if (!offline) {
    try {
      const res = await fetch(ERRORS_ENDPOINT, {
        headers: {
          accept: 'application/json',
          'user-agent': 'ai-split-tunnel-and-antiban-kit-bot/1.0 (+https://ping4u.cc)',
        },
        signal: AbortSignal.timeout(20000),
      });
      if (res.ok) {
        const remote = await res.json();
        if (Array.isArray(remote?.errors) && remote.errors.length >= 40) {
          return { source: ERRORS_ENDPOINT, catalog: remote };
        }
      }
    } catch {
      // Fall through to local catalog snapshot
    }
  }
  if (!existsSync(LOCAL_CATALOG_PATH)) {
    throw new Error(`Local error catalog missing: ${LOCAL_CATALOG_PATH}`);
  }
  return {
    source: 'data/error-codes.json',
    catalog: JSON.parse(readFileSync(LOCAL_CATALOG_PATH, 'utf8')),
  };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const offline = args.includes('--offline');

  validateRules(ROOT);
  const { source, catalog } = await loadCatalog(offline);

  // Never downgrade local catalog if remote returns fewer entries (e.g., before new branch deploy)
  let effectiveCatalog = catalog;
  let effectiveSource = source;
  if (source !== 'data/error-codes.json' && existsSync(LOCAL_CATALOG_PATH)) {
    const local = JSON.parse(readFileSync(LOCAL_CATALOG_PATH, 'utf8'));
    if (Array.isArray(local?.errors) && local.errors.length > catalog.errors.length) {
      effectiveCatalog = local;
      effectiveSource = `data/error-codes.json (kept richer local snapshot: ${local.errors.length} vs remote ${catalog.errors.length})`;
    }
  }

  const nextReadme = updateReadmeContent(readFileSync(README_PATH, 'utf8'), effectiveCatalog);
  if (dryRun) {
    console.log(`DRY RUN OK: validated 6 rule files, rendered ${effectiveCatalog.errors.length} errors from ${effectiveSource}.`);
    return;
  }

  mkdirSync(path.dirname(LOCAL_CATALOG_PATH), { recursive: true });
  writeFileSync(LOCAL_CATALOG_PATH, JSON.stringify(effectiveCatalog, null, 2) + '\n', 'utf8');
  writeFileSync(README_PATH, nextReadme, 'utf8');
  console.log(
    `Validated 6 rule files and updated README.md with ${effectiveCatalog.errors.length} errors from ${effectiveSource}.`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

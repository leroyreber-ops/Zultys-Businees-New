#!/usr/bin/env node
/**
 * seo-postbuild.mjs — zero-dependency ESM postbuild pipeline.
 * Runs automatically after `npm run build` on Netlify (package.json "postbuild").
 *
 * 1. Resolves the production domain (process.env.URL, else canonical domain
 *    from sitemap.xml).
 * 2. Resolves the IndexNow key (process.env.INDEXNOW_KEY, else a deterministic
 *    32-char hex key derived from the domain) and writes dist/[key].txt.
 * 3. Parses every <loc> URL from dist/sitemap.xml (or public/sitemap.xml).
 * 4. Scans all prerendered HTML in dist/ (including /es/ routes), strips
 *    script/style/nav/footer, extracts h1-h3 + paragraphs, and writes
 *    dist/llms.txt (index + 1-line summaries) and dist/llms-full.txt
 *    (full clean markdown per page under its canonical URL).
 * 5. Production only (CONTEXT === 'production'): POSTs the sitemap URL list
 *    to IndexNow. Network errors are logged, never fail the build.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';
const log = (...a) => console.log('[seo-postbuild]', ...a);

function readFirst(paths) {
  for (const p of paths) if (existsSync(p)) return { path: p, text: readFileSync(p, 'utf8') };
  return null;
}

function resolveDomain(sitemapText) {
  if (process.env.URL) {
    try { return new URL(process.env.URL).host; } catch { /* fall through */ }
  }
  const m = sitemapText && sitemapText.match(/<loc>\s*(https?:\/\/[^/<\s]+)/i);
  if (m) return m[1].replace(/^https?:\/\//, '');
  return null;
}

function resolveKey(domain) {
  const env = (process.env.INDEXNOW_KEY || '').trim().toLowerCase();
  if (/^[0-9a-f]{32}$/.test(env)) return env;
  // Deterministic 32-char hex key derived from the domain (stable across deploys).
  return createHash('md5').update(`indexnow:${domain}`).digest('hex');
}

function parseSitemapUrls(xml) {
  if (!xml) return [];
  const urls = [];
  const re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let m;
  while ((m = re.exec(xml))) urls.push(m[1].trim());
  return [...new Set(urls)];
}

function walkHtml(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkHtml(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

const decode = (s) => s
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&quot;/gi, '"')
  .replace(/&#0?39;|&apos;/gi, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

function cleanText(html) {
  return decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function extractPage(html, canonicalFallback) {
  const noChrome = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');
  const canon = (html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) ||
                 html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i) || [])[1] || canonicalFallback;
  const title = cleanText((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const headings = [];
  const hRe = /<(h[123])[^>]*>([\s\S]*?)<\/\1>/gi;
  let hm;
  while ((hm = hRe.exec(noChrome))) {
    const t = cleanText(hm[2]);
    if (t) headings.push({ level: Number(hm[1][1]), text: t });
  }
  const paras = [];
  const pRe = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let pm;
  while ((pm = pRe.exec(noChrome))) {
    const t = cleanText(pm[1]);
    if (t.length >= 20) paras.push(t);
  }
  return { canonical: canon, title, headings, paras };
}

function routeToUrl(file, domain) {
  let rel = relative(DIST, file).replace(/\\/g, '/');
  rel = rel.replace(/(^|\/)index\.html$/, '$1');
  return `https://${domain}/${rel}`;
}

async function main() {
  if (!existsSync(DIST)) { log('No dist/ directory — skipping.'); return; }
  const sitemap = readFirst([join(DIST, 'sitemap.xml'), 'public/sitemap.xml']);
  const domain = resolveDomain(sitemap && sitemap.text);
  if (!domain) { log('Could not resolve domain (no env URL, no sitemap <loc>) — skipping.'); return; }
  log('Domain:', domain);

  const key = resolveKey(domain);
  writeFileSync(join(DIST, `${key}.txt`), key);
  log('IndexNow key file written:', `${key}.txt`);

  const sitemapUrls = parseSitemapUrls(sitemap && sitemap.text);
  log('Sitemap URLs:', sitemapUrls.length);

  // Build page content map from prerendered HTML.
  const pages = new Map();
  for (const file of walkHtml(DIST)) {
    const html = readFileSync(file, 'utf8');
    const page = extractPage(html, routeToUrl(file, domain));
    if (page.canonical && (page.headings.length || page.paras.length)) pages.set(page.canonical, page);
  }
  log('Pages extracted from HTML:', pages.size);

  const ordered = (sitemapUrls.length ? sitemapUrls : [...pages.keys()])
    .filter((u) => pages.has(u));
  // Only sitemap (indexable) URLs are listed — noindexed pages (e.g. weak
  // templated city pages excluded from the sitemap) stay out of llms.txt.

  const isEs = (u) => /\/es(\/|$)/.test(new URL(u).pathname);
  const enUrls = ordered.filter((u) => !isEs(u));
  const esUrls = ordered.filter(isEs);
  const siteName = (pages.get(`https://${domain}/`) || {}).title || domain;

  const llms = [];
  llms.push(`# ${siteName}`);
  llms.push('');
  llms.push(`> Official website: https://${domain}/ — English-language website and service (en-US).`);
  llms.push('');
  llms.push('## English pages');
  for (const u of enUrls) {
    const p = pages.get(u);
    const summary = (p.paras[0] || p.title || '').slice(0, 200);
    llms.push(`- [${p.title || u}](${u}): ${summary}`);
  }
  if (esUrls.length) {
    llms.push('');
    llms.push('## Páginas en español');
    for (const u of esUrls) {
      const p = pages.get(u);
      const summary = (p.paras[0] || p.title || '').slice(0, 200);
      llms.push(`- [${p.title || u}](${u}): ${summary}`);
    }
  }
  writeFileSync(join(DIST, 'llms.txt'), llms.join('\n') + '\n');
  log('llms.txt written:', ordered.length, 'pages listed');

  const full = [];
  for (const u of ordered) {
    const p = pages.get(u);
    full.push(`# ${u}`);
    full.push('');
    if (p.title) full.push(`Title: ${p.title}`, '');
    for (const h of p.headings) full.push(`${'#'.repeat(h.level)} ${h.text}`, '');
    for (const para of p.paras) full.push(para, '');
    full.push('---', '');
  }
  writeFileSync(join(DIST, 'llms-full.txt'), full.join('\n'));
  log('llms-full.txt written');

  if (process.env.CONTEXT !== 'production') {
    log(`CONTEXT=${process.env.CONTEXT || '(unset)'} — not production, IndexNow ping skipped.`);
    return;
  }
  const urlList = sitemapUrls.length ? sitemapUrls : ordered;
  if (!urlList.length) { log('No URLs to submit to IndexNow.'); return; }
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: domain,
        key,
        keyLocation: `https://${domain}/${key}.txt`,
        urlList: urlList.slice(0, 10000),
      }),
      signal: AbortSignal.timeout(15000),
    });
    log('IndexNow submission status:', res.status, `(${urlList.length} URLs)`);
  } catch (err) {
    log('IndexNow ping failed (build continues):', err && err.message ? err.message : err);
  }
}

main().catch((err) => {
  // Never fail the Netlify build because of the SEO postbuild step.
  console.error('[seo-postbuild] Non-fatal error:', err);
});

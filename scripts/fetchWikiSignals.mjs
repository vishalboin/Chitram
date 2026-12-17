import fs from 'node:fs';
import path from 'node:path';

const CACHE_DIR = path.resolve('scripts/.cache');
const EN_PAGES_FILE = path.join(CACHE_DIR, 'wiki_pages.json');
const TE_PAGES_FILE = path.join(CACHE_DIR, 'te_wiki_pages.json');
const WD_BASE_FILE = path.join(CACHE_DIR, 'telugu_base.json');
const WD_META_FILE = path.join(CACHE_DIR, 'telugu_wd_meta.json');
const SIGNALS_CACHE = path.join(CACHE_DIR, 'wiki_signals.json');

const UA = 'ChitramCatalog/1.0 (contact@chitram.app)';
const PV_START = '2025120100';
const PV_END = '2026113000';

async function fetchJson(url, allow404 = false, attempt = 1) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(4500),
    });
    if (allow404 && res.status === 404) return null;
    if ((res.status === 429 || res.status >= 500) && attempt <= 2) {
      await new Promise((r) => setTimeout(r, 1200));
      return fetchJson(url, allow404, attempt + 1);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    if (attempt <= 1) {
      await new Promise((r) => setTimeout(r, 400));
      return fetchJson(url, allow404, attempt + 1);
    }
    throw err;
  }
}

async function resolveAndGetMeta(lang, titles, existingMeta) {
  const wikiHost = `${lang}.wikipedia.org`;
  const unresolved = titles.filter((t) => !(t in existingMeta));
  console.log(`[${lang}.meta] Total ${titles.length}, remaining ${unresolved.length}`);

  for (let i = 0; i < unresolved.length; i += 50) {
    const batch = unresolved.slice(i, i + 50);
    const url = new URL(`https://${wikiHost}/w/api.php`);
    url.searchParams.set('action', 'query');
    url.searchParams.set('prop', 'info|langlinks|linkshere');
    url.searchParams.set('lllimit', 'max');
    url.searchParams.set('lhnamespace', '0');
    url.searchParams.set('lhlimit', '200');
    url.searchParams.set('redirects', '1');
    url.searchParams.set('format', 'json');
    url.searchParams.set('formatversion', '2');
    url.searchParams.set('titles', batch.join('|'));

    const data = await fetchJson(url.toString());
    const redirects = {};
    for (const r of data?.query?.redirects || []) redirects[r.from] = r.to;

    const pageInfo = {};
    for (const p of data?.query?.pages || []) {
      if (p.missing) continue;
      pageInfo[p.title] = {
        canonical: p.title,
        length: p.length || 0,
        langlinks: (p.langlinks || []).length + 1,
        backlinks: (p.linkshere || []).length,
      };
    }

    for (const orig of batch) {
      const target = redirects[orig] || orig;
      existingMeta[orig] = pageInfo[target] || { canonical: target, length: 0, langlinks: 0, backlinks: 0 };
      if (target !== orig && pageInfo[target]) existingMeta[target] = pageInfo[target];
    }

    await new Promise((r) => setTimeout(r, 120));
  }
}

async function fetchRestPageviews(lang, canonicalTitles, cacheMap, onCheckpoint) {
  const project = `${lang}.wikipedia`;
  const missing = canonicalTitles.filter((t) => t && !(t in cacheMap));
  console.log(`[${lang}.pv] Canonical ${canonicalTitles.length}, remaining ${missing.length}`);
  if (missing.length === 0) return;

  let cursor = 0;
  let completed = 0;
  const CONCURRENCY = 20;

  async function worker() {
    while (cursor < missing.length) {
      const idx = cursor++;
      const title = missing[idx];
      const encoded = encodeURIComponent(title.replace(/ /g, '_'));
      const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/${project}/all-access/user/${encoded}/monthly/${PV_START}/${PV_END}`;
      try {
        const data = await fetchJson(url, true);
        const views = data?.items
          ? data.items.reduce((sum, it) => sum + (it.views || 0), 0)
          : 0;
        cacheMap[title] = views;
      } catch {
        cacheMap[title] = 0;
      }
      completed++;
      if (completed % 200 === 0) {
        onCheckpoint();
        console.log(`[${lang}.pv] ${completed}/${missing.length}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  onCheckpoint();
  console.log(`[${lang}.pv] Done (${missing.length})`);
}

async function main() {
  const enPages = fs.existsSync(EN_PAGES_FILE) ? JSON.parse(fs.readFileSync(EN_PAGES_FILE, 'utf8')) : {};
  const tePages = fs.existsSync(TE_PAGES_FILE) ? JSON.parse(fs.readFileSync(TE_PAGES_FILE, 'utf8')) : {};
  const wdBase = fs.existsSync(WD_BASE_FILE) ? JSON.parse(fs.readFileSync(WD_BASE_FILE, 'utf8')) : [];
  const wdMeta = fs.existsSync(WD_META_FILE) ? JSON.parse(fs.readFileSync(WD_META_FILE, 'utf8')) : [];

  const enTitleSet = new Set();
  for (const [k, content] of Object.entries(enPages)) {
    if (content && !/^List of /i.test(k)) enTitleSet.add(k);
  }
  for (const row of wdBase) {
    const u = row.enWiki?.value || '';
    if (u.startsWith('https://en.wikipedia.org/wiki/')) {
      const t = decodeURIComponent(u.slice('https://en.wikipedia.org/wiki/'.length)).replace(/_/g, ' ');
      if (t && !/^List of /i.test(t)) enTitleSet.add(t);
    }
  }

  const teTitleSet = new Set();
  for (const [k, content] of Object.entries(tePages)) {
    if (content) teTitleSet.add(k);
  }
  for (const row of wdMeta) {
    if (row.teWiki) teTitleSet.add(row.teWiki);
  }

  const signals = fs.existsSync(SIGNALS_CACHE)
    ? JSON.parse(fs.readFileSync(SIGNALS_CACHE, 'utf8'))
    : { enMeta: {}, teMeta: {}, enViews: {}, teViews: {} };

  signals.enViews = signals.enViews || {};
  signals.teViews = signals.teViews || {};
  delete signals.enViews60;
  delete signals.teViews60;

  const save = () => fs.writeFileSync(SIGNALS_CACHE, JSON.stringify(signals));

  await resolveAndGetMeta('en', Array.from(enTitleSet), signals.enMeta);
  await resolveAndGetMeta('te', Array.from(teTitleSet), signals.teMeta);
  save();

  const enCanonical = Array.from(
    new Set(Object.values(signals.enMeta).filter((m) => m.length > 0 && m.canonical).map((m) => m.canonical))
  );
  await fetchRestPageviews('en', enCanonical, signals.enViews, save);

  const hasEnQid = new Set(wdBase.filter((r) => r.enWiki?.value).map((r) => r.film.value.split('/').pop()));
  const teOnlyCanonical = Array.from(
    new Set(
      wdMeta
        .filter((r) => r.teWiki && !hasEnQid.has(r.id))
        .map((r) => signals.teMeta[r.teWiki]?.canonical || r.teWiki)
        .filter(Boolean)
    )
  );
  await fetchRestPageviews('te', teOnlyCanonical, signals.teViews, save);

  save();
  console.log('Saved complete wiki_signals.json:', {
    enMeta: Object.keys(signals.enMeta).length,
    teMeta: Object.keys(signals.teMeta).length,
    enViews: Object.keys(signals.enViews).length,
    teViews: Object.keys(signals.teViews).length,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

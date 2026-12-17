import fs from 'node:fs';
import path from 'node:path';

const CACHE_DIR = path.resolve('scripts/.cache');
const CAT_CACHE_FILE = path.join(CACHE_DIR, 'wiki_categories.json');
const PAGES_CACHE_FILE = path.join(CACHE_DIR, 'wiki_pages.json');

const UA = 'ChitramCatalog/1.0 (https://chitram.local; research@chitram.local)';

async function fetchJson(url) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.status === 429 || res.status >= 500) {
      const waitMs = attempt * 2000;
      console.log(`[retry ${res.status}] waiting ${waitMs}ms...`);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return res.json();
  }
  throw new Error(`Failed after retries: ${url}`);
}

async function getCategoryMembers(cmtitle, cmtype = 'page|subcat') {
  const items = [];
  let cmcontinue = '';
  while (true) {
    const url = new URL('https://en.wikipedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('list', 'categorymembers');
    url.searchParams.set('cmtitle', cmtitle);
    url.searchParams.set('cmtype', cmtype);
    url.searchParams.set('cmlimit', '500');
    url.searchParams.set('format', 'json');
    if (cmcontinue) url.searchParams.set('cmcontinue', cmcontinue);

    const data = await fetchJson(url.toString());
    for (const m of data?.query?.categorymembers ?? []) {
      items.push(m);
    }
    cmcontinue = data?.continue?.cmcontinue ?? '';
    if (!cmcontinue) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  return items;
}

async function collectCategoryTree(rootCategories, maxDepth = 1) {
  const visitedCats = new Set();
  const catTitlesMap = {};

  async function walk(cat, depth) {
    if (visitedCats.has(cat)) return;
    visitedCats.add(cat);
    const members = await getCategoryMembers(cat);
    const pages = [];
    const subcats = [];
    for (const m of members) {
      if (m.ns === 0) pages.push(m.title);
      else if (m.ns === 14) subcats.push(m.title);
    }
    catTitlesMap[cat] = pages;
    console.log(`[cat] ${cat}: ${pages.length} pages, ${subcats.length} subcats`);
    await new Promise((r) => setTimeout(r, 220));
    if (depth < maxDepth) {
      for (const sc of subcats) {
        if (/soundtrack|album|poster|stub|list/i.test(sc)) continue;
        await walk(sc, depth + 1);
      }
    }
  }

  for (const root of rootCategories) {
    await walk(root, 0);
  }
  return catTitlesMap;
}

async function fetchWikiBatch(titles) {
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.searchParams.set('action', 'query');
  url.searchParams.set('prop', 'revisions');
  url.searchParams.set('rvprop', 'content');
  url.searchParams.set('rvsection', '0');
  url.searchParams.set('redirects', '1');
  url.searchParams.set('format', 'json');
  url.searchParams.set('formatversion', '2');
  url.searchParams.set('titles', titles.join('|'));

  const data = await fetchJson(url.toString());
  const map = {};
  const redirectMap = {};
  for (const r of data?.query?.redirects ?? []) {
    redirectMap[r.to] = redirectMap[r.to] || [];
    redirectMap[r.to].push(r.from);
  }
  for (const page of data?.query?.pages ?? []) {
    if (page.missing) continue;
    const content = page.revisions?.[0]?.content ?? '';
    if (!content) continue;
    map[page.title] = content;
    for (const from of redirectMap[page.title] ?? []) {
      map[from] = content;
    }
  }
  return map;
}

function decodeWikiTitle(enWikiUrl) {
  const prefix = 'https://en.wikipedia.org/wiki/';
  if (!enWikiUrl || !enWikiUrl.startsWith(prefix)) return null;
  return decodeURIComponent(enWikiUrl.slice(prefix.length)).replace(/_/g, ' ');
}

async function main() {
  let catData;
  if (fs.existsSync(CAT_CACHE_FILE)) {
    console.log('[cache] wiki_categories');
    catData = JSON.parse(fs.readFileSync(CAT_CACHE_FILE, 'utf8'));
  } else {
    const decadeCats = [
      'Category:1930s Telugu-language films',
      'Category:1940s Telugu-language films',
      'Category:1950s Telugu-language films',
      'Category:1960s Telugu-language films',
      'Category:1970s Telugu-language films',
      'Category:1980s Telugu-language films',
      'Category:1990s Telugu-language films',
      'Category:2000s Telugu-language films',
      'Category:2010s Telugu-language films',
      'Category:2020s Telugu-language films',
    ];
    const specialCats = [
      'Category:Geetha Arts films',
      'Category:Sri Venkateswara Creations films',
      'Category:Mythri Movie Makers films',
      'Category:Suresh Productions films',
      'Category:Vyjayanthi Movies films',
      'Category:DVV Entertainment films',
      'Category:UV Creations films',
      'Category:People Media Factory films',
      'Category:Haarika & Hassine Creations films',
      'Category:Annapurna Studios films',
      'Category:Telugu remakes of Tamil films',
      'Category:Telugu remakes of Malayalam films',
      'Category:Telugu remakes of Hindi films',
      'Category:Telugu remakes of Kannada films',
      'Category:2024 Telugu-language films',
      'Category:2025 Telugu-language films',
    ];

    const decades = await collectCategoryTree(decadeCats, 1);
    const specials = await collectCategoryTree(specialCats, 0);
    catData = { ...decades, ...specials };
    fs.writeFileSync(CAT_CACHE_FILE, JSON.stringify(catData));
    console.log('[saved] wiki_categories');
  }

  const allTitlesSet = new Set();
  for (const [cat, titles] of Object.entries(catData)) {
    if (cat.includes('Telugu-language films') || cat.includes('Telugu remakes') || cat.includes('films')) {
      for (const t of titles) {
        if (!/^List of /i.test(t) && !/soundtrack/i.test(t)) {
          allTitlesSet.add(t);
        }
      }
    }
  }

  const wdBasePath = path.join(CACHE_DIR, 'telugu_base.json');
  if (fs.existsSync(wdBasePath)) {
    const wdBase = JSON.parse(fs.readFileSync(wdBasePath, 'utf8'));
    for (const row of wdBase) {
      const t = decodeWikiTitle(row.enWiki?.value);
      if (t && !/^List of /i.test(t)) allTitlesSet.add(t);
    }
  }

  const existingPages = fs.existsSync(PAGES_CACHE_FILE)
    ? JSON.parse(fs.readFileSync(PAGES_CACHE_FILE, 'utf8'))
    : {};

  const remainingTitles = Array.from(allTitlesSet).filter((t) => !(t in existingPages));
  console.log(
    `Total unique Wikipedia film titles: ${allTitlesSet.size}, remaining to fetch: ${remainingTitles.length}`
  );

  const BATCH_SIZE = 50;
  for (let i = 0; i < remainingTitles.length; i += BATCH_SIZE) {
    const batch = remainingTitles.slice(i, i + BATCH_SIZE);
    const map = await fetchWikiBatch(batch);
    for (const t of batch) {
      existingPages[t] = map[t] ?? '';
    }
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(remainingTitles.length / BATCH_SIZE);
    if (batchNum % 10 === 0 || i + BATCH_SIZE >= remainingTitles.length) {
      fs.writeFileSync(PAGES_CACHE_FILE, JSON.stringify(existingPages));
      console.log(`[pages] ${batchNum}/${totalBatches} saved (${Object.keys(existingPages).length} total)`);
    }
    await new Promise((r) => setTimeout(r, 300));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

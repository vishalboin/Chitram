import fs from 'node:fs';
import path from 'node:path';

const CACHE_DIR = path.resolve('scripts/.cache');
const YEARLY_CACHE = path.join(CACHE_DIR, 'wiki_yearly_lists.json');
const WD_META_CACHE = path.join(CACHE_DIR, 'telugu_wd_meta.json');
const TE_PAGES_CACHE = path.join(CACHE_DIR, 'te_wiki_pages.json');

const UA = 'ChitramCatalog/1.0 (https://chitram.local; research@chitram.local)';

async function fetchJson(url, attempt = 1) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if ((res.status === 429 || res.status >= 500) && attempt <= 5) {
    const waitMs = attempt * 2000;
    console.log(`[retry ${res.status}] waiting ${waitMs}ms...`);
    await new Promise((r) => setTimeout(r, waitMs));
    return fetchJson(url, attempt + 1);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchYearlyLists() {
  if (fs.existsSync(YEARLY_CACHE)) {
    const existing = JSON.parse(fs.readFileSync(YEARLY_CACHE, 'utf8'));
    if (Object.keys(existing).length >= 90) {
      console.log(`[cache] wiki_yearly_lists: ${Object.keys(existing).length} pages`);
      return existing;
    }
  }

  const listUrl = new URL('https://en.wikipedia.org/w/api.php');
  listUrl.searchParams.set('action', 'query');
  listUrl.searchParams.set('list', 'allpages');
  listUrl.searchParams.set('apprefix', 'List of Telugu films of');
  listUrl.searchParams.set('aplimit', '200');
  listUrl.searchParams.set('format', 'json');

  const listData = await fetchJson(listUrl.toString());
  const titles = (listData?.query?.allpages || [])
    .map((p) => p.title)
    .filter((t) => !/dubbed|box office|grossing/i.test(t));

  console.log(`[yearly] Fetching ${titles.length} yearly list pages...`);
  const pages = {};
  for (let i = 0; i < titles.length; i += 25) {
    const batch = titles.slice(i, i + 25);
    const url = new URL('https://en.wikipedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('prop', 'revisions');
    url.searchParams.set('rvprop', 'content');
    url.searchParams.set('redirects', '1');
    url.searchParams.set('format', 'json');
    url.searchParams.set('formatversion', '2');
    url.searchParams.set('titles', batch.join('|'));

    const data = await fetchJson(url.toString());
    for (const p of data?.query?.pages || []) {
      if (!p.missing && p.revisions?.[0]?.content) {
        pages[p.title] = p.revisions[0].content;
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  fs.writeFileSync(YEARLY_CACHE, JSON.stringify(pages));
  console.log(`[saved] wiki_yearly_lists: ${Object.keys(pages).length} pages`);
  return pages;
}

async function fetchWikidataMeta() {
  if (fs.existsSync(WD_META_CACHE)) {
    const existing = JSON.parse(fs.readFileSync(WD_META_CACHE, 'utf8'));
    if (existing.length > 1000) {
      console.log(`[cache] telugu_wd_meta: ${existing.length} rows`);
      return existing;
    }
  }

  console.log('[wikidata] Querying te.wikipedia sitelinks + English/Telugu labels + IMDb IDs...');
  const sparql = `
SELECT ?film ?teWiki ?imdb ?teLabel ?enLabel WHERE {
  ?film wdt:P31/wdt:P279* wd:Q11424 ;
        wdt:P364 wd:Q8097 .
  OPTIONAL {
    ?teWiki schema:about ?film ;
            schema:isPartOf <https://te.wikipedia.org/> .
  }
  OPTIONAL { ?film wdt:P345 ?imdb . }
  OPTIONAL { ?film rdfs:label ?teLabel . FILTER(LANG(?teLabel) = "te") }
  OPTIONAL { ?film rdfs:label ?enLabel . FILTER(LANG(?enLabel) = "en") }
}`;
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const data = await fetchJson(url);
  const rows = (data?.results?.bindings || []).map((r) => ({
    id: r.film?.value?.split('/').pop() || '',
    teWiki: r.teWiki?.value
      ? decodeURIComponent(r.teWiki.value.replace('https://te.wikipedia.org/wiki/', '')).replace(/_/g, ' ')
      : '',
    imdb: r.imdb?.value || '',
    teLabel: r.teLabel?.value || '',
    enLabel: r.enLabel?.value || '',
  }));

  fs.writeFileSync(WD_META_CACHE, JSON.stringify(rows));
  console.log(`[saved] telugu_wd_meta: ${rows.length} rows`);
  return rows;
}

async function fetchTeWikiPages(wdMeta) {
  const existing = fs.existsSync(TE_PAGES_CACHE)
    ? JSON.parse(fs.readFileSync(TE_PAGES_CACHE, 'utf8'))
    : {};

  // Also grab category members from te.wikipedia Telugu films category tree (depth 1)
  const teTitles = new Set();
  for (const r of wdMeta) {
    if (r.teWiki && !/^జాబితా|^List/i.test(r.teWiki)) {
      teTitles.add(r.teWiki);
    }
  }

  async function walkTeCat(catTitle, depth) {
    let cmcontinue = '';
    const subcats = [];
    while (true) {
      const url = new URL('https://te.wikipedia.org/w/api.php');
      url.searchParams.set('action', 'query');
      url.searchParams.set('list', 'categorymembers');
      url.searchParams.set('cmtitle', catTitle);
      url.searchParams.set('cmtype', 'page|subcat');
      url.searchParams.set('cmlimit', '500');
      url.searchParams.set('format', 'json');
      if (cmcontinue) url.searchParams.set('cmcontinue', cmcontinue);

      const data = await fetchJson(url.toString());
      for (const m of data?.query?.categorymembers || []) {
        if (m.ns === 0 && !/జాబితా|నటులు|పాటలు/i.test(m.title)) {
          teTitles.add(m.title);
        } else if (m.ns === 14 && depth < 1) {
          subcats.push(m.title);
        }
      }
      cmcontinue = data?.continue?.cmcontinue || '';
      if (!cmcontinue) break;
      await new Promise((r) => setTimeout(r, 200));
    }
    for (const sc of subcats) {
      if (/సినిమాలు/.test(sc)) {
        await walkTeCat(sc, depth + 1);
      }
    }
  }

  await walkTeCat('వర్గం:తెలుగు సినిమాలు', 0);

  const remaining = Array.from(teTitles).filter((t) => !(t in existing));
  console.log(`[te.wiki] Total titles: ${teTitles.size}, remaining to fetch: ${remaining.length}`);

  for (let i = 0; i < remaining.length; i += 50) {
    const batch = remaining.slice(i, i + 50);
    const url = new URL('https://te.wikipedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('prop', 'revisions');
    url.searchParams.set('rvprop', 'content');
    url.searchParams.set('rvsection', '0');
    url.searchParams.set('redirects', '1');
    url.searchParams.set('format', 'json');
    url.searchParams.set('formatversion', '2');
    url.searchParams.set('titles', batch.join('|'));

    const data = await fetchJson(url.toString());
    const map = {};
    for (const p of data?.query?.pages || []) {
      if (!p.missing && p.revisions?.[0]?.content) {
        map[p.title] = p.revisions[0].content;
      }
    }
    for (const t of batch) {
      existing[t] = map[t] || '';
    }
    if ((i / 50 + 1) % 10 === 0 || i + 50 >= remaining.length) {
      fs.writeFileSync(TE_PAGES_CACHE, JSON.stringify(existing));
      console.log(`[te.wiki] saved ${Math.min(i + 50, remaining.length)}/${remaining.length}`);
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  return existing;
}

async function main() {
  await fetchYearlyLists();
  const wdMeta = await fetchWikidataMeta();
  await fetchTeWikiPages(wdMeta);
  console.log('Expanded catalog sources cached!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import fs from 'node:fs';
import path from 'node:path';

const CACHE_DIR = path.resolve('scripts/.cache');
const OUT_FILE = path.resolve('src/data/masterCatalog.json');

fs.mkdirSync(CACHE_DIR, { recursive: true });

const SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';

async function runSparql(name, query) {
  const cachePath = path.join(CACHE_DIR, `${name}.json`);
  if (fs.existsSync(cachePath)) {
    console.log(`[cache] ${name}`);
    return JSON.parse(fs.readFileSync(cachePath, 'utf8'));
  }

  console.log(`[fetch] ${name}...`);
  const url = new URL(SPARQL_ENDPOINT);
  url.searchParams.set('query', query);

  const res = await fetch(url, {
    headers: {
      Accept: 'application/sparql-results+json',
      'User-Agent': 'ChitramTeluguCinemaCatalog/1.0 (trivia research)',
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`SPARQL ${name} failed (${res.status}): ${body.slice(0, 300)}`);
  }

  const json = await res.json();
  const rows = json?.results?.bindings ?? [];
  fs.writeFileSync(cachePath, JSON.stringify(rows));
  console.log(`[saved] ${name}: ${rows.length} rows`);
  return rows;
}

function qid(uri) {
  if (!uri) return null;
  const idx = uri.lastIndexOf('/');
  return idx >= 0 ? uri.slice(idx + 1) : uri;
}

async function main() {
  // 1. Base Telugu films (all ~7,300 films with P364 = Telugu Q8097)
  const baseRows = await runSparql(
    'telugu_base',
    `
    SELECT ?film ?filmLabel (MIN(YEAR(?date)) AS ?year) (SAMPLE(?sitelinks) AS ?sl) ?enWiki ?teWiki WHERE {
      ?film wdt:P31 wd:Q11424;
            wdt:P364 wd:Q8097.
      OPTIONAL { ?film wdt:P577 ?date. }
      OPTIONAL { ?film wikibase:sitelinks ?sitelinks. }
      OPTIONAL { ?enWiki schema:about ?film; schema:isPartOf <https://en.wikipedia.org/>. }
      OPTIONAL { ?teWiki schema:about ?film; schema:isPartOf <https://te.wikipedia.org/>. }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en,te". }
    }
    GROUP BY ?film ?filmLabel ?enWiki ?teWiki
    `
  );

  // 2. All original languages on those Telugu films (to flag bilinguals vs mis-tagged dubbed films)
  const langRows = await runSparql(
    'telugu_langs',
    `
    SELECT ?film ?lang ?langLabel WHERE {
      ?film wdt:P31 wd:Q11424;
            wdt:P364 wd:Q8097;
            wdt:P364 ?lang.
      FILTER(?lang != wd:Q8097)
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }
    `
  );

  // 3. Aliases (English + Telugu) on Telugu films
  const aliasRows = await runSparql(
    'telugu_aliases',
    `
    SELECT ?film (GROUP_CONCAT(DISTINCT ?alt; separator="|") AS ?alts) WHERE {
      ?film wdt:P31 wd:Q11424;
            wdt:P364 wd:Q8097;
            skos:altLabel ?alt.
      FILTER(LANG(?alt) = "en")
    }
    GROUP BY ?film
    `
  );

  // 4. Directors (P57) & Composers (P86)
  const dirCompRows = await runSparql(
    'telugu_dir_comp',
    `
    SELECT ?film
      (GROUP_CONCAT(DISTINCT ?dirLabel; separator="|") AS ?dirs)
      (GROUP_CONCAT(DISTINCT ?compLabel; separator="|") AS ?comps)
    WHERE {
      ?film wdt:P31 wd:Q11424;
            wdt:P364 wd:Q8097.
      OPTIONAL { ?film wdt:P57 ?dir. ?dir rdfs:label ?dirLabel. FILTER(LANG(?dirLabel) = "en") }
      OPTIONAL { ?film wdt:P86 ?comp. ?comp rdfs:label ?compLabel. FILTER(LANG(?compLabel) = "en") }
    }
    GROUP BY ?film
    `
  );

  // 5. Production Companies (P272) & Cast (P161)
  const prodRows = await runSparql(
    'telugu_prod',
    `
    SELECT ?film (GROUP_CONCAT(DISTINCT ?prodLabel; separator="|") AS ?prods) WHERE {
      ?film wdt:P31 wd:Q11424;
            wdt:P364 wd:Q8097;
            wdt:P272 ?prod.
      ?prod rdfs:label ?prodLabel.
      FILTER(LANG(?prodLabel) = "en")
    }
    GROUP BY ?film
    `
  );

  const castRows = await runSparql(
    'telugu_cast',
    `
    SELECT ?film (GROUP_CONCAT(DISTINCT ?actorLabel; separator="|") AS ?actors) WHERE {
      ?film wdt:P31 wd:Q11424;
            wdt:P364 wd:Q8097;
            wdt:P161 ?actor.
      ?actor rdfs:label ?actorLabel.
      FILTER(LANG(?actorLabel) = "en")
    }
    GROUP BY ?film
    `
  );

  // 6. Based-on / Remake source language (P144 based on)
  const remakeRows = await runSparql(
    'telugu_remakes',
    `
    SELECT ?film ?srcLabel ?srcLangLabel WHERE {
      ?film wdt:P31 wd:Q11424;
            wdt:P364 wd:Q8097;
            wdt:P144 ?src.
      ?src wdt:P31 wd:Q11424;
           wdt:P364 ?srcLang.
      ?src rdfs:label ?srcLabel. FILTER(LANG(?srcLabel) = "en")
      ?srcLang rdfs:label ?srcLangLabel. FILTER(LANG(?srcLangLabel) = "en")
    }
    `
  );

  // 7. Notable Non-Telugu Indian films for Dubbed-Film detection
  // (Tamil Q5885, Malayalam Q36236, Kannada Q33673, Hindi Q1568 with >= 4 sitelinks OR Telugu Wikipedia article)
  const nonTeluguRows = await runSparql(
    'indian_dubbed_pool',
    `
    SELECT ?film ?filmLabel ?langLabel (MIN(YEAR(?date)) AS ?year) (SAMPLE(?sitelinks) AS ?sl) ?teLabel WHERE {
      VALUES ?lang { wd:Q5885 wd:Q36236 wd:Q33673 wd:Q1568 }
      ?film wdt:P31 wd:Q11424;
            wdt:P364 ?lang;
            wikibase:sitelinks ?sitelinks.
      FILTER NOT EXISTS { ?film wdt:P364 wd:Q8097. }
      OPTIONAL { ?film wdt:P577 ?date. }
      OPTIONAL { ?film rdfs:label ?teLabel. FILTER(LANG(?teLabel) = "te") }
      FILTER(?sitelinks >= 5 || BOUND(?teLabel))
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }
    GROUP BY ?film ?filmLabel ?langLabel ?teLabel
    `
  );

  console.log('Summary:', {
    baseRows: baseRows.length,
    langRows: langRows.length,
    aliasRows: aliasRows.length,
    dirCompRows: dirCompRows.length,
    prodRows: prodRows.length,
    castRows: castRows.length,
    remakeRows: remakeRows.length,
    nonTeluguRows: nonTeluguRows.length,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

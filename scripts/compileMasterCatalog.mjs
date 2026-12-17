import fs from 'node:fs';
import path from 'node:path';

const CACHE_DIR = path.resolve('scripts/.cache');
const OUT_CATALOG = path.resolve('src/data/masterCatalog.json');

const wikiPages = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'wiki_pages.json'), 'utf8'));
const wikiCats = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'wiki_categories.json'), 'utf8'));
const wdBase = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'telugu_base.json'), 'utf8'));
const wdLangs = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'telugu_langs.json'), 'utf8'));
const wdAliases = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'telugu_aliases.json'), 'utf8'));
const wdDirComp = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'telugu_dir_comp.json'), 'utf8'));
const wdProd = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'telugu_prod.json'), 'utf8'));
const wdCast = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'telugu_cast.json'), 'utf8'));
const wdRemakes = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'telugu_remakes.json'), 'utf8'));
const wdNonTelugu = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'indian_dubbed_pool.json'), 'utf8'));
const wdNonTeluguAliases = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'indian_dubbed_aliases.json'), 'utf8'));

const yearlyLists = fs.existsSync(path.join(CACHE_DIR, 'wiki_yearly_lists.json'))
  ? JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'wiki_yearly_lists.json'), 'utf8'))
  : {};
const wdMetaRows = fs.existsSync(path.join(CACHE_DIR, 'telugu_wd_meta.json'))
  ? JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'telugu_wd_meta.json'), 'utf8'))
  : [];
const tePages = fs.existsSync(path.join(CACHE_DIR, 'te_wiki_pages.json'))
  ? JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'te_wiki_pages.json'), 'utf8'))
  : {};
const wikiSignals = fs.existsSync(path.join(CACHE_DIR, 'wiki_signals.json'))
  ? JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'wiki_signals.json'), 'utf8'))
  : { enMeta: {}, teMeta: {}, enViews: {}, teViews: {} };

// ============================================================================
// Telugu Script -> Phonetic Latin Transliterator (for 1,800+ Telugu-only titles)
// ============================================================================
const TE_VOWELS = {
  'అ': 'a', 'ఆ': 'aa', 'ఇ': 'i', 'ఈ': 'ee', 'ఉ': 'u', 'ఊ': 'oo',
  'ఋ': 'ru', 'ఎ': 'e', 'ఏ': 'e', 'ఐ': 'ai', 'ఒ': 'o', 'ఓ': 'o', 'ఔ': 'au',
};
const TE_MATRAS = {
  'ా': 'aa', 'ి': 'i', 'ీ': 'ee', 'ు': 'u', 'ూ': 'oo',
  'ృ': 'ru', 'ె': 'e', 'ే': 'e', 'ై': 'ai', 'ొ': 'o', 'ో': 'o', 'ౌ': 'au',
};
const TE_CONS = {
  'క': 'k', 'ఖ': 'kh', 'గ': 'g', 'ఘ': 'gh', 'ఙ': 'ng',
  'చ': 'ch', 'ఛ': 'chh', 'జ': 'j', 'ఝ': 'jh', 'ఞ': 'ny',
  'ట': 't', 'ఠ': 'th', 'డ': 'd', 'ఢ': 'dh', 'ణ': 'n',
  'త': 'th', 'థ': 'th', 'ద': 'd', 'ధ': 'dh', 'న': 'n',
  'ప': 'p', 'ఫ': 'ph', 'బ': 'b', 'భ': 'bh', 'మ': 'm',
  'య': 'y', 'ర': 'r', 'ఱ': 'r', 'ల': 'l', 'ళ': 'l', 'వ': 'v',
  'శ': 'sh', 'ష': 'sh', 'స': 's', 'హ': 'h',
};
const TE_DIGITS = {
  '౦': '0', '౧': '1', '౨': '2', '౩': '3', '౪': '4',
  '౫': '5', '౬': '6', '౭': '7', '౮': '8', '౯': '9',
};

function transliterateTelugu(input) {
  if (!input || !/[\u0C00-\u0C7F]/.test(input)) return input;
  const chars = Array.from(input);
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];
    if (TE_DIGITS[ch]) {
      out += TE_DIGITS[ch];
    } else if (TE_VOWELS[ch]) {
      out += TE_VOWELS[ch];
    } else if (TE_CONS[ch]) {
      if (next === '్') {
        out += TE_CONS[ch];
        i++;
      } else if (TE_MATRAS[next]) {
        out += TE_CONS[ch] + TE_MATRAS[next];
        i++;
      } else {
        out += TE_CONS[ch] + 'a';
      }
    } else if (ch === 'ం') {
      const nCons = next && TE_CONS[next] ? TE_CONS[next] : '';
      out += /^[pbm]/.test(nCons) || !next || /\s/.test(next) ? 'm' : 'n';
    } else if (ch === 'ః') {
      out += 'ha';
    } else if (!/[\u0C00-\u0C7F]/.test(ch)) {
      out += ch;
    }
  }
  return out
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

function cleanDisplayTitle(rawTitle) {
  let s = String(rawTitle || '')
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^/]*\/>/gi, '')
    .replace(/\{\{\s*Lang\|[^|]+\|([^}]+)\}\}/gi, '$1')
    .replace(/\{\{\s*(?:transl|langx)\|[^|]+\|([^}]+)\}\}/gi, '$1')
    .replace(/\{\{[^}]*(?:\}\}|$)/g, '')
    .replace(/^(?:[a-zA-Z-]+\s*=\s*"[^"]*"\s*)+(?:\|\s*)?/g, '')
    .replace(/^scope="[^"]*"\s*\|\s*/i, '');

  // If bilingual <br/> title (e.g. "రౌద్రం రణం రుధిరం <br/> RRR" or "Kondura (Hindi)<br/>Anugraham (Telugu)"), pick best Latin Telugu part
  if (/<br\s*\/?>/i.test(s)) {
    const parts = s.split(/<br\s*\/?>/i).map((p) => p.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
    const teTagged = parts.find((p) => /\(Telugu\)/i.test(p));
    const latinPart = parts.find((p) => /[a-zA-Z]/.test(p) && !/\((?:Hindi|Tamil|Malayalam|Kannada)\)/i.test(p));
    s = teTagged ? teTagged.replace(/\s*\(Telugu\)/i, '') : latinPart || parts[0] || s;
  }

  return s
    .replace(/<[^>]+>/g, '')
    .replace(/''+/g, '')
    .replace(/\s*\((?:Dubbed[^)]*|A 1st Telugu[^)]*)\)\s*$/i, '')
    .replace(/\s*\(\d{4}(?:\s+Telugu|\s+Indian)?\s*(?:film|సినిమా|చిత్రం)\)\s*$/i, '')
    .replace(/\s*\((?:Telugu|Indian)?\s*(?:film|సినిమా|చిత్రం)\)\s*$/i, '')
    .replace(/\.+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normKey(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function phoneticMergeKey(s) {
  const k = normKey(s);
  return k
    .replace(/aa+/g, 'a')
    .replace(/ee+/g, 'i')
    .replace(/ii+/g, 'i')
    .replace(/oo+/g, 'u')
    .replace(/uu+/g, 'u')
    .replace(/ch+/g, 'c')
    .replace(/dh/g, 'd')
    .replace(/th/g, 't')
    .replace(/bh/g, 'b')
    .replace(/gh/g, 'g')
    .replace(/kh/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/sh/g, 's')
    .replace(/w/g, 'v')
    .replace(/(.)\1+/g, '$1');
}

function hasLatin(s) {
  return /[a-zA-Z]/.test(s);
}

function extractInfobox(wikitext) {
  const startMatch = wikitext.match(/\{\{\s*Infobox\s+(?:film|సినిమా)\b/i);
  if (!startMatch || startMatch.index == null) return '';
  let i = startMatch.index;
  let depth = 0;
  while (i < wikitext.length) {
    if (wikitext[i] === '{' && wikitext[i + 1] === '{') {
      depth++;
      i += 2;
      continue;
    }
    if (wikitext[i] === '}' && wikitext[i + 1] === '}') {
      depth--;
      i += 2;
      if (depth <= 0) return wikitext.slice(startMatch.index, i);
      continue;
    }
    i++;
  }
  return wikitext.slice(startMatch.index);
}

function parseInfoboxFields(infobox) {
  const fields = {};
  if (!infobox) return fields;
  let depth = 0;
  let inRef = false;
  let currentKey = null;
  let currentVal = '';

  const flush = () => {
    if (currentKey) fields[currentKey.toLowerCase().trim()] = currentVal.trim();
  };

  for (let i = 0; i < infobox.length; i++) {
    const two = infobox.slice(i, i + 2);
    if (!inRef && two === '{{') {
      depth++;
      currentVal += '{{';
      i++;
      continue;
    }
    if (!inRef && two === '}}') {
      depth = Math.max(0, depth - 1);
      if (depth === 0) {
        flush();
        break;
      }
      currentVal += '}}';
      i++;
      continue;
    }
    if (two === '[[') {
      depth++;
      currentVal += '[[';
      i++;
      continue;
    }
    if (two === ']]') {
      depth = Math.max(0, depth - 1);
      currentVal += ']]';
      i++;
      continue;
    }
    if (infobox.slice(i, i + 4).toLowerCase() === '<ref') inRef = true;
    if (inRef && infobox.slice(i, i + 6).toLowerCase() === '</ref>') {
      inRef = false;
      i += 5;
      continue;
    }
    if (inRef && infobox[i] === '/' && infobox[i + 1] === '>') {
      inRef = false;
      i++;
      continue;
    }
    if (depth === 1 && !inRef && infobox[i] === '|') {
      const rest = infobox.slice(i + 1);
      const eqMatch = rest.match(/^\s*([a-zA-Z0-9_ ]+?)\s*=/);
      if (eqMatch) {
        flush();
        currentKey = eqMatch[1];
        currentVal = '';
        i += eqMatch[0].length;
        continue;
      }
    }
    if (!inRef && currentKey) currentVal += infobox[i];
  }
  return fields;
}

function cleanWikiFieldList(raw) {
  if (!raw) return [];
  const s = raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^/]*\/>/gi, '')
    .replace(/\{\{\s*(?:ubl|unbulleted list|plainlist|flatlist|hlist|cast listing|small|nowrap)\s*\|/gi, '\n')
    .replace(/\{\{\s*break\s*\}\}/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/''+/g, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\}\}/g, '\n')
    .replace(/\|/g, '\n');

  const items = [];
  for (let line of s.split(/[\n*•,]/)) {
    line = line
      .replace(/^\s*[-–•*]\s*/, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!line || line.length < 2) continue;
    if (/^(?:see below|various|tba|tbd|none|na|n\/a)$/i.test(line)) continue;
    if (/^(?:music|songs|score|background score|playback|theme|soundtrack)\s*:/i.test(line)) {
      const after = line.split(':').slice(1).join(':').trim();
      if (after) items.push(after);
      continue;
    }
    items.push(line);
  }
  return Array.from(new Set(items));
}

function extractYear(fields, wikitext) {
  const rel = fields.released || fields.release_date || '';
  const fd = rel.match(/\{\{\s*Film\s+date\s*\|[^}]*?(\d{4})/i);
  if (fd) return Number(fd[1]);
  const sd = rel.match(/\{\{\s*Start\s+date\s*\|[^}]*?(\d{4})/i);
  if (sd) return Number(sd[1]);
  const y1 = rel.match(/\b(19[3-9]\d|20[0-2]\d)\b/);
  if (y1) return Number(y1[1]);
  const shortDesc = wikitext.match(/\{\{\s*Short\s+description\s*\|\s*(\d{4})\b/i);
  if (shortDesc) return Number(shortDesc[1]);
  const leadYear = wikitext.slice(0, 2200).match(/is\s+an?\s+(?:\w+\s+)?(\d{4})\s+(?:Indian\s+)?Telugu/i);
  if (leadYear) return Number(leadYear[1]);
  const teLeadYear = wikitext.slice(0, 1200).match(/\b(19[3-9]\d|20[0-2]\d)\b/);
  if (teLeadYear) return Number(teLeadYear[1]);
  return undefined;
}

const PERSON_ALIASES = new Map([
  ['venkatesh daggubati', 'Venkatesh'],
  ['daggubati venkatesh', 'Venkatesh'],
  ['victory venkatesh', 'Venkatesh'],
  ['వెంకటేష్', 'Venkatesh'],
  ['దగ్గుబాటి వెంకటేష్', 'Venkatesh'],
  ['konidela chiranjeevi', 'Chiranjeevi'],
  ['megastar chiranjeevi', 'Chiranjeevi'],
  ['చిరంజీవి', 'Chiranjeevi'],
  ['కొణిదెల చిరంజీవి', 'Chiranjeevi'],
  ['balakrishna', 'Nandamuri Balakrishna'],
  ['balakrishna nandamuri', 'Nandamuri Balakrishna'],
  ['బాలకృష్ణ', 'Nandamuri Balakrishna'],
  ['నందమూరి బాలకృష్ణ', 'Nandamuri Balakrishna'],
  ['n t rama rao jr', 'Jr. NTR'],
  ['n. t. rama rao jr.', 'Jr. NTR'],
  ['jr ntr', 'Jr. NTR'],
  ['ntr jr', 'Jr. NTR'],
  ['tarak', 'Jr. NTR'],
  ['జూనియర్ ఎన్టీఆర్', 'Jr. NTR'],
  ['akkineni nagarjuna', 'Nagarjuna'],
  ['nagarjuna akkineni', 'Nagarjuna'],
  ['నాగార్జున', 'Nagarjuna'],
  ['pawan kalyan', 'Pawan Kalyan'],
  ['పవన్ కళ్యాణ్', 'Pawan Kalyan'],
  ['mahesh babu', 'Mahesh Babu'],
  ['మహేష్ బాబు', 'Mahesh Babu'],
  ['allu arjun', 'Allu Arjun'],
  ['అల్లు అర్జున్', 'Allu Arjun'],
  ['ram charan', 'Ram Charan'],
  ['రామ్ చరణ్', 'Ram Charan'],
  ['prabhas', 'Prabhas'],
  ['ప్రభాస్', 'Prabhas'],
  ['ravi teja', 'Ravi Teja'],
  ['రవితేజ', 'Ravi Teja'],
  ['nani', 'Nani'],
  ['నాని', 'Nani'],
  ['vijay deverakonda', 'Vijay Deverakonda'],
  ['n. t. rama rao', 'N. T. Rama Rao'],
  ['nt rama rao', 'N. T. Rama Rao'],
  ['నందమూరి తారక రామారావు', 'N. T. Rama Rao'],
  ['akkineni nageswara rao', 'Akkineni Nageswara Rao'],
  ['అక్కినేని నాగేశ్వరరావు', 'Akkineni Nageswara Rao'],
  ['krishna', 'Krishna'],
  ['కృష్ణ', 'Krishna'],
  ['m m keeravani', 'M. M. Keeravani'],
  ['m. m. keeravani', 'M. M. Keeravani'],
  ['m.m. keeravani', 'M. M. Keeravani'],
  ['mm keeravani', 'M. M. Keeravani'],
  ['m. m. keeravaani', 'M. M. Keeravani'],
  ['keeravani', 'M. M. Keeravani'],
  ['marakathamani', 'M. M. Keeravani'],
  ['m. m. kreem', 'M. M. Keeravani'],
  ['ఎం.ఎం.కీరవాణి', 'M. M. Keeravani'],
  ['కీరవాణి', 'M. M. Keeravani'],
  ['devi sri prasad', 'Devi Sri Prasad'],
  ['dsp', 'Devi Sri Prasad'],
  ['దేవిశ్రీ ప్రసాద్', 'Devi Sri Prasad'],
  ['thaman s', 'Thaman S'],
  ['s. thaman', 'Thaman S'],
  ['ss thaman', 'Thaman S'],
  ['s.s. thaman', 'Thaman S'],
  ['mani sharma', 'Mani Sharma'],
  ['మణిశర్మ', 'Mani Sharma'],
  ['anirudh ravichander', 'Anirudh Ravichander'],
  ['koti', 'Koti'],
  ['కోటి', 'Koti'],
  ['raj-koti', 'Raj-Koti'],
  ['రాజ్-కోటి', 'Raj-Koti'],
  ['ilaiyaraaja', 'Ilaiyaraaja'],
  ['ilayaraja', 'Ilaiyaraaja'],
  ['ఇళయరాజా', 'Ilaiyaraaja'],
  ['chakri', 'Chakri'],
  ['చక్రి', 'Chakri'],
  ['k. chakravarthy', 'K. Chakravarthy'],
  ['చక్రవర్తి', 'K. Chakravarthy'],
  ['r. p. patnaik', 'R. P. Patnaik'],
  ['mickey j meyer', 'Mickey J. Meyer'],
  ['mickey j. meyer', 'Mickey J. Meyer'],
  ['bheems ceciroleo', 'Bheems Ceciroleo'],
  ['brahmanandam', 'Brahmanandam'],
  ['k. vishwanath', 'K. Viswanath'],
  ['k. viswanath', 'K. Viswanath'],
  ['s. s. rajamouli', 'S. S. Rajamouli'],
  ['ss rajamouli', 'S. S. Rajamouli'],
  ['trivikram srinivas', 'Trivikram Srinivas'],
  ['srinu vaitla', 'Srinu Vaitla'],
  ['boyapati srinu', 'Boyapati Srinu'],
  ['sukumar', 'Sukumar'],
  ['puri jagannadh', 'Puri Jagannadh'],
  ['koratala siva', 'Koratala Siva'],
  ['anil ravipudi', 'Anil Ravipudi'],
  ['nag ashwin', 'Nag Ashwin'],
  ['sekhar kammula', 'Sekhar Kammula'],
  ['k. raghavendra rao', 'K. Raghavendra Rao'],
  ['dasari narayana rao', 'Dasari Narayana Rao'],
  ['jandhyala', 'Jandhyala'],
  ['ram gopal varma', 'Ram Gopal Varma'],
  ['b. gopal', 'B. Gopal'],
  ['v. v. vinayak', 'V. V. Vinayak'],
  ['harish shankar', 'Harish Shankar'],
  ['indukuri sunil varma', 'Sunil'],
]);

function normalizePerson(raw) {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (PERSON_ALIASES.has(cleaned.toLowerCase())) return PERSON_ALIASES.get(cleaned.toLowerCase());
  if (/[\u0C00-\u0C7F]/.test(cleaned)) {
    return transliterateTelugu(cleaned);
  }
  return cleaned;
}

const STUDIO_ALIASES = new Map([
  ['geetha arts', 'Geetha Arts'],
  ['ga2 pictures', 'Geetha Arts'],
  ['allu aravind', 'Geetha Arts'],
  ['bunny vas', 'Geetha Arts'],
  ['గీతా ఆర్ట్స్', 'Geetha Arts'],
  ['sri venkateswara creations', 'Sri Venkateswara Creations'],
  ['dil raju', 'Sri Venkateswara Creations'],
  ['mythri movie makers', 'Mythri Movie Makers'],
  ['suresh productions', 'Suresh Productions'],
  ['d. ramanayudu', 'Suresh Productions'],
  ['d. ramanaidu', 'Suresh Productions'],
  ['సురేష్ ప్రొడక్షన్స్', 'Suresh Productions'],
  ['vyjayanthi movies', 'Vyjayanthi Movies'],
  ['swapna cinema', 'Vyjayanthi Movies'],
  ['c. aswani dutt', 'Vyjayanthi Movies'],
  ['c. ashwini dutt', 'Vyjayanthi Movies'],
  ['dvv entertainment', 'DVV Entertainment'],
  ['dvv danayya', 'DVV Entertainment'],
  ['uv creations', 'UV Creations'],
  ['haarika & hassine creations', 'Haarika & Hassine Creations'],
  ['sithara entertainments', 'Sithara Entertainments'],
  ['people media factory', 'People Media Factory'],
  ['annapurna studios', 'Annapurna Studios'],
  ['14 reels entertainment', '14 Reels Entertainment'],
  ['arka media works', 'Arka Media Works'],
  ['konidela production company', 'Konidela Production Company'],
  ['sri lakshmi narasimha productions', 'Sri Lakshmi Narasimha Productions'],
]);

function normalizeStudio(raw) {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  const lower = cleaned.toLowerCase();
  if (STUDIO_ALIASES.has(lower)) return STUDIO_ALIASES.get(lower);
  for (const [k, v] of STUDIO_ALIASES.entries()) {
    if (lower.includes(k)) return v;
  }
  if (/[\u0C00-\u0C7F]/.test(cleaned)) {
    return transliterateTelugu(cleaned);
  }
  return cleaned;
}

const catTagsByTitle = new Map();
function addCatTag(title, type, val) {
  if (!catTagsByTitle.has(title)) catTagsByTitle.set(title, { studios: [], remakes: [] });
  const entry = catTagsByTitle.get(title);
  if (type === 'studio' && !entry.studios.includes(val)) entry.studios.push(val);
  if (type === 'remake' && !entry.remakes.includes(val)) entry.remakes.push(val);
}

const catToStudio = {
  'Category:Geetha Arts films': 'Geetha Arts',
  'Category:Sri Venkateswara Creations films': 'Sri Venkateswara Creations',
  'Category:Mythri Movie Makers films': 'Mythri Movie Makers',
  'Category:Suresh Productions films': 'Suresh Productions',
  'Category:Vyjayanthi Movies films': 'Vyjayanthi Movies',
  'Category:DVV Entertainment films': 'DVV Entertainment',
  'Category:UV Creations films': 'UV Creations',
  'Category:People Media Factory films': 'People Media Factory',
  'Category:Haarika & Hassine Creations films': 'Haarika & Hassine Creations',
  'Category:Annapurna Studios films': 'Annapurna Studios',
};

const catToRemake = {
  'Category:Telugu remakes of Tamil films': 'Tamil',
  'Category:Telugu remakes of Malayalam films': 'Malayalam',
  'Category:Telugu remakes of Hindi films': 'Hindi',
  'Category:Telugu remakes of Kannada films': 'Kannada',
};

for (const [cat, titles] of Object.entries(wikiCats)) {
  if (catToStudio[cat]) for (const t of titles) addCatTag(t, 'studio', catToStudio[cat]);
  if (catToRemake[cat]) for (const t of titles) addCatTag(t, 'remake', catToRemake[cat]);
}

const wdLangMap = new Map();
for (const r of wdLangs) {
  const id = r.film.value.split('/').pop();
  if (!wdLangMap.has(id)) wdLangMap.set(id, []);
  wdLangMap.get(id).push(r.langLabel.value);
}

const wdAliasMap = new Map();
for (const r of wdAliases) {
  const id = r.film.value.split('/').pop();
  wdAliasMap.set(id, r.alts.value.split('|').filter(Boolean));
}

const wdDirCompMap = new Map();
for (const r of wdDirComp) {
  const id = r.film.value.split('/').pop();
  wdDirCompMap.set(id, {
    dirs: (r.dirs?.value || '').split('|').filter(Boolean).map(normalizePerson),
    comps: (r.comps?.value || '').split('|').filter(Boolean).map(normalizePerson),
  });
}

const wdProdMap = new Map();
for (const r of wdProd) {
  const id = r.film.value.split('/').pop();
  wdProdMap.set(id, (r.prods?.value || '').split('|').filter(Boolean).map(normalizeStudio));
}

const wdCastMap = new Map();
for (const r of wdCast) {
  const id = r.film.value.split('/').pop();
  wdCastMap.set(id, (r.actors?.value || '').split('|').filter(Boolean).map(normalizePerson));
}

const wdRemakeMap = new Map();
for (const r of wdRemakes) {
  const id = r.film.value.split('/').pop();
  if (!wdRemakeMap.has(id)) wdRemakeMap.set(id, []);
  wdRemakeMap.get(id).push(r.srcLangLabel.value);
}

const wdExtraById = new Map();
for (const r of wdMetaRows) {
  wdExtraById.set(r.id, r);
}

function decodeWikiTitle(enWikiUrl) {
  const prefix = 'https://en.wikipedia.org/wiki/';
  if (!enWikiUrl || !enWikiUrl.startsWith(prefix)) return null;
  return decodeURIComponent(enWikiUrl.slice(prefix.length)).replace(/_/g, ' ');
}

const filmsByKey = new Map();

function upsertFilm(film) {
  if (!film.title || !hasLatin(film.title) || /^Q\d+$/.test(film.title)) return;
  if (/^(?:List of |Category:|Template:|File:|Wikipedia:)/i.test(film.title)) return;
  if (/\(soundtrack\)$/i.test(film.title) || /^unknown$/i.test(film.title)) return;
  if (
    /^(?:ghajini|aranmanai\s*4|bichagadu|aparichitudu|robo|enthiran|premalu|kantara|amaran|maharaja|jailer|leo|kaithi|manjummel boys|aavesham)$/i.test(
      film.title
    )
  ) {
    return;
  }
  if (film.year && (film.year > 2026 || film.year < 1931)) return;

  const pKey = phoneticMergeKey(film.title);
  if (!pKey) return;
  const exactKey = `${pKey}__${film.year || 'x'}`;
  const unknownKey = `${pKey}__x`;
  let targetKey = exactKey;

  if (!filmsByKey.has(exactKey) && film.year && filmsByKey.has(unknownKey)) {
    const existing = filmsByKey.get(unknownKey);
    filmsByKey.delete(unknownKey);
    filmsByKey.set(exactKey, existing);
  } else if (!filmsByKey.has(exactKey) && !film.year) {
    for (const k of filmsByKey.keys()) {
      if (k.startsWith(`${pKey}__`)) {
        targetKey = k;
        break;
      }
    }
  }

  const prev = filmsByKey.get(targetKey);
  if (!prev) {
    filmsByKey.set(targetKey, {
      title: film.title,
      year: film.year,
      sitelinks: film.sitelinks || 0,
      langlinks: film.langlinks || 0,
      wikiLen: film.wikiLen || 0,
      enViews: film.enViews || 0,
      teViews: film.teViews || 0,
      hasEnWiki: Boolean(film.hasEnWiki),
      aliases: new Set(film.aliases || []),
      cast: new Set(film.cast || []),
      directors: new Set(film.directors || []),
      composers: new Set(film.composers || []),
      studios: new Set(film.studios || []),
      remakeOfLangs: new Set(film.remakeOfLangs || []),
    });
  } else {
    if (film.hasEnWiki && !prev.hasEnWiki) {
      prev.aliases.add(prev.title);
      prev.title = film.title;
      prev.hasEnWiki = true;
    } else if (normKey(film.title) !== normKey(prev.title)) {
      prev.aliases.add(film.title);
    }
    if (film.year && !prev.year) prev.year = film.year;
    if ((film.sitelinks || 0) > prev.sitelinks) prev.sitelinks = film.sitelinks;
    if ((film.langlinks || 0) > prev.langlinks) prev.langlinks = film.langlinks;
    if ((film.wikiLen || 0) > prev.wikiLen) prev.wikiLen = film.wikiLen;
    if ((film.enViews || 0) > prev.enViews) prev.enViews = film.enViews;
    if ((film.teViews || 0) > prev.teViews) prev.teViews = film.teViews;
    for (const a of film.aliases || []) prev.aliases.add(a);
    for (const c of film.cast || []) prev.cast.add(c);
    for (const d of film.directors || []) prev.directors.add(d);
    for (const m of film.composers || []) prev.composers.add(m);
    for (const s of film.studios || []) prev.studios.add(s);
    for (const r of film.remakeOfLangs || []) prev.remakeOfLangs.add(r);
  }
}

function getEnSignal(wikiTitle) {
  if (!wikiTitle) return { views: 0, length: 0, langlinks: 0 };
  const m = wikiSignals.enMeta?.[wikiTitle];
  const canon = m?.canonical || wikiTitle;
  const views = wikiSignals.enViews?.[canon] || wikiSignals.enViews?.[wikiTitle] || 0;
  return {
    views,
    length: m?.length || 0,
    langlinks: m?.langlinks || 0,
  };
}

function getTeSignal(teTitle) {
  if (!teTitle) return { views: 0, length: 0, langlinks: 0 };
  const m = wikiSignals.teMeta?.[teTitle];
  const canon = m?.canonical || teTitle;
  const views = wikiSignals.teViews?.[canon] || wikiSignals.teViews?.[teTitle] || 0;
  return {
    views,
    length: m?.length || 0,
    langlinks: m?.langlinks || 0,
  };
}

// ============================================================================
// 1. Ingest 3,920 English Wikipedia Telugu film pages
// ============================================================================
const wikiMetaByTitle = new Map();
for (const [wikiTitle, wikitext] of Object.entries(wikiPages)) {
  if (!wikitext) continue;
  const lead = wikitext.slice(0, 2600);
  if (/unreleased|shelved|upcoming\s+(?:indian\s+)?telugu/i.test(lead) && !/released/i.test(lead)) {
    const y = extractYear(parseInfoboxFields(extractInfobox(wikitext)), wikitext);
    if (!y || y >= 2026) continue;
  }

  const infobox = extractInfobox(wikitext);
  const fields = parseInfoboxFields(infobox);
  const firstSentence = lead.split(/\.\s/)[0] || lead.slice(0, 500);
  const leadIsOtherLangFilm =
    /\b(?:Tamil|Hindi|Malayalam|Kannada)-language\b/i.test(firstSentence) &&
    !/\bTelugu-language\b/i.test(firstSentence) &&
    !/\bbilingual\b/i.test(firstSentence) &&
    !/\bsimultaneously\b/i.test(lead.slice(0, 900));
  if (leadIsOtherLangFilm) continue;

  const cleanTitle = cleanDisplayTitle(fields.name || wikiTitle);
  if (/^ghajini$/i.test(cleanTitle)) continue;
  const year = extractYear(fields, wikitext);
  const cast = cleanWikiFieldList(fields.starring).map(normalizePerson);
  const directors = cleanWikiFieldList(fields.director).map(normalizePerson);
  const composers = cleanWikiFieldList(fields.music).map(normalizePerson);
  const studios = [
    ...cleanWikiFieldList(fields.studio),
    ...cleanWikiFieldList(fields.production_companies),
    ...cleanWikiFieldList(fields.producer),
  ]
    .map(normalizeStudio)
    .filter((s) => s.length >= 3);

  const catTags = catTagsByTitle.get(wikiTitle);
  if (catTags) {
    for (const s of catTags.studios) studios.push(s);
  }

  const remakeOfLangs = new Set(catTags?.remakes || []);
  const remakeLead = lead.match(
    /remake\s+of\s+the\s+(Tamil|Malayalam|Hindi|Kannada|Bengali|Marathi|Korean|English)\b/i
  );
  if (remakeLead) remakeOfLangs.add(remakeLead[1]);

  const aliases = [];
  const baseFromUrl = cleanDisplayTitle(wikiTitle);
  if (normKey(baseFromUrl) !== normKey(cleanTitle)) aliases.push(baseFromUrl);
  if (fields.name && normKey(cleanDisplayTitle(fields.name)) !== normKey(cleanTitle)) {
    aliases.push(cleanDisplayTitle(fields.name));
  }

  const sig = getEnSignal(wikiTitle);
  wikiMetaByTitle.set(wikiTitle, { cleanTitle, year });

  upsertFilm({
    title: cleanTitle,
    year,
    sitelinks: 2,
    langlinks: sig.langlinks,
    wikiLen: Math.max(wikitext.length, sig.length),
    enViews: sig.views,
    hasEnWiki: true,
    aliases,
    cast,
    directors,
    composers,
    studios,
    remakeOfLangs: Array.from(remakeOfLangs),
  });
}

// ============================================================================
// 2. Merge Wikidata Telugu films (INCLUDING 1,800+ Telugu-script labels!)
// ============================================================================
for (const row of wdBase) {
  const id = row.film.value.split('/').pop();
  const enWikiTitle = decodeWikiTitle(row.enWiki?.value);
  if (enWikiTitle && wikiPages[enWikiTitle] && !wikiMetaByTitle.has(enWikiTitle)) continue;
  const mappedWiki = enWikiTitle ? wikiMetaByTitle.get(enWikiTitle) : null;

  const extra = wdExtraById.get(id);
  const teWikiTitle = extra?.teWiki || '';
  const rawLabel = extra?.enLabel || row.filmLabel?.value || extra?.teLabel || teWikiTitle || '';
  let cleanBase = cleanDisplayTitle(rawLabel);

  // If label is in Telugu script, check te.wiki infobox English name or transliterate!
  const teWikitext = teWikiTitle ? tePages[teWikiTitle] || '' : '';
  const teFields = teWikitext ? parseInfoboxFields(extractInfobox(teWikitext)) : {};
  let title = mappedWiki ? mappedWiki.cleanTitle : cleanBase;

  if (!hasLatin(title)) {
    const teName = teFields.name ? cleanDisplayTitle(teFields.name) : '';
    if (teName && hasLatin(teName)) {
      title = teName;
    } else if (/[\u0C00-\u0C7F]/.test(cleanBase)) {
      title = transliterateTelugu(cleanBase);
    }
  }
  if (!hasLatin(title) || /^Q\d+$/.test(title)) continue;

  const otherLangs = wdLangMap.get(id) || [];
  if (otherLangs.length > 0 && !enWikiTitle) continue;

  const year =
    mappedWiki?.year ||
    (row.year?.value ? Number(row.year.value) : undefined) ||
    (teWikitext ? extractYear(teFields, teWikitext) : undefined);
  const sl = row.sl?.value ? Number(row.sl.value) : 0;
  const dc = wdDirCompMap.get(id) || { dirs: [], comps: [] };
  const cast = [...(wdCastMap.get(id) || [])];
  const prods = [...(wdProdMap.get(id) || [])];
  const remakes = wdRemakeMap.get(id) || [];
  const aliases = [...(wdAliasMap.get(id) || [])];

  if (teWikitext) {
    for (const c of cleanWikiFieldList(teFields.starring)) cast.push(normalizePerson(c));
    for (const d of cleanWikiFieldList(teFields.director)) dc.dirs.push(normalizePerson(d));
    for (const m of cleanWikiFieldList(teFields.music)) dc.comps.push(normalizePerson(m));
    for (const s of [...cleanWikiFieldList(teFields.studio), ...cleanWikiFieldList(teFields.producer)]) {
      prods.push(normalizeStudio(s));
    }
  }

  const enSig = getEnSignal(enWikiTitle);
  const teSig = getTeSignal(teWikiTitle);

  upsertFilm({
    title,
    year,
    sitelinks: sl,
    langlinks: Math.max(sl, enSig.langlinks, teSig.langlinks),
    wikiLen: Math.max(enSig.length, teSig.length, teWikitext.length),
    enViews: enSig.views,
    teViews: teSig.views,
    hasEnWiki: Boolean(enWikiTitle),
    aliases:
      mappedWiki && normKey(cleanDisplayTitle(rawLabel)) !== normKey(title)
        ? [...aliases, cleanDisplayTitle(rawLabel)]
        : aliases,
    cast,
    directors: dc.dirs,
    composers: dc.comps,
    studios: prods.filter((s) => s.length >= 3),
    remakeOfLangs: remakes,
  });
}

// ============================================================================
// 3. Ingest Telugu Wikipedia-only film articles not linked to Telugu Wikidata
// ============================================================================
for (const [teTitle, wikitext] of Object.entries(tePages)) {
  if (!wikitext || /^వర్గం:|^మూస:|^జాబితా/i.test(teTitle)) continue;
  const lead = wikitext.slice(0, 1200);
  // Skip non-Telugu dubbed pages
  if (/అనువాదం|డబ్బింగ్\s*(?:చిత్రం|సినిమా)/i.test(lead)) continue;
  const infobox = extractInfobox(wikitext);
  const fields = parseInfoboxFields(infobox);
  const langField = (fields.language || '').toLowerCase();
  if (langField && /(?:తమిళ|హిందీ|కన్నడ|మలయాళ|tamil|hindi|kannada|malayalam)/i.test(langField) && !/(?:తెలుగు|telugu)/i.test(langField)) {
    continue;
  }

  const teClean = cleanDisplayTitle(teTitle);
  const nameField = fields.name ? cleanDisplayTitle(fields.name) : '';
  const latinTitle =
    nameField && hasLatin(nameField)
      ? nameField
      : hasLatin(teClean)
      ? teClean
      : transliterateTelugu(teClean);
  if (!latinTitle || !hasLatin(latinTitle)) continue;

  const year = extractYear(fields, wikitext);
  const teSig = getTeSignal(teTitle);

  upsertFilm({
    title: latinTitle,
    year,
    sitelinks: 1,
    langlinks: Math.max(1, teSig.langlinks),
    wikiLen: Math.max(wikitext.length, teSig.length),
    teViews: teSig.views,
    hasEnWiki: false,
    cast: cleanWikiFieldList(fields.starring).map(normalizePerson),
    directors: cleanWikiFieldList(fields.director).map(normalizePerson),
    composers: cleanWikiFieldList(fields.music).map(normalizePerson),
    studios: [...cleanWikiFieldList(fields.studio), ...cleanWikiFieldList(fields.producer)]
      .map(normalizeStudio)
      .filter((s) => s.length >= 3),
  });
}

// ============================================================================
// 4. Ingest English Wikipedia Yearly List Tables ("List of Telugu films of YYYY")
// ============================================================================
function stripCellAttr(rawCell) {
  let c = String(rawCell || '').trim();
  let rowspan = 1;
  let colspan = 1;
  // Detect cell attribute prefix separated by a single | (not || or [[...]])
  const bracketIdx = c.search(/\[\[|\{\{|\'\'/);
  const pipeIdx = c.indexOf('|');
  if (pipeIdx !== -1 && (bracketIdx === -1 || pipeIdx < bracketIdx)) {
    const attrPart = c.slice(0, pipeIdx);
    if (/(?:rowspan|colspan|style|align|bgcolor|class|scope)\s*=/i.test(attrPart)) {
      const rs = attrPart.match(/rowspan\s*=\s*"?(\d+)/i);
      const cs = attrPart.match(/colspan\s*=\s*"?(\d+)/i);
      if (rs) rowspan = Math.max(1, Number(rs[1]));
      if (cs) colspan = Math.max(1, Number(cs[1]));
      c = c.slice(pipeIdx + 1).trim();
    }
  }
  return { content: c, rowspan, colspan };
}

function stripWikiLinks(cell) {
  return String(cell || '')
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^/]*\/>/gi, '')
    .replace(/\{\{\s*(?:efn|efn-lg|sfn|nb|refn|sort|sortname)[^}]*(?:\}\}|$)/gi, '')
    .replace(/\{\{\s*(?:Lang|transl|langx)\|[^|]+\|([^}]+)\}\}/gi, '$1')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/''+/g, '')
    .replace(/<br\s*\/?>/gi, ', ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

for (const [pageTitle, wikitext] of Object.entries(yearlyLists)) {
  if (!wikitext) continue;
  const pageYearMatch = pageTitle.match(/\b(19[3-9]\d|20[0-2]\d)\b/);
  const defaultYear = pageYearMatch ? Number(pageYearMatch[1]) : undefined;

  // Strip Dubbed films sections before parsing tables
  const cleanWiki = wikitext.split(/==\s*(?:Dubbed|Re-releases|Soundtracks|Remakes dubbed)/i)[0];
  const tables = cleanWiki.match(/\{\|[\s\S]*?\|\}/g) || [];

  for (const tbl of tables) {
    if (/Highest grossing|Box office|Rank/i.test(tbl.slice(0, 350))) continue;
    const rows = tbl.split(/\n\|-/);
    if (rows.length < 2) continue;

    let colMap = null;
    const activeRowspans = [];

    for (const row of rows) {
      const trimmed = row.trim();
      if (!trimmed) continue;

      if (!colMap && (trimmed.startsWith('!') || /\n!/.test(trimmed))) {
        const headers = trimmed
          .replace(/^!/, '')
          .split(/!!|\n!/)
          .map((h) => stripWikiLinks(stripCellAttr(h).content).toLowerCase());
        const findCol = (re) => headers.findIndex((h) => re.test(h));
        const titleCol = findCol(/\b(?:title|film|movie|name)\b/);
        if (titleCol !== -1) {
          colMap = {
            title: titleCol,
            director: findCol(/\bdirector\b/),
            cast: findCol(/\b(?:cast|starring|actors)\b/),
            music: findCol(/\b(?:music|composer)\b/),
            studio: findCol(/\b(?:production|studio|banner|producer)\b/),
            year: findCol(/\byear\b/),
            notes: findCol(/\bnotes?|remarks?\b/),
            totalCols: headers.length,
          };
          activeRowspans.length = 0;
        }
        continue;
      }

      if (!colMap) continue;
      // Parse raw cell tokens
      const rawTokens = [];
      for (const line of trimmed.split('\n')) {
        const l = line.trim();
        if (!l || l.startsWith('!') || l === '|}' || l.startsWith('{|') || l.startsWith('|+')) continue;
        const cleanLine = l.startsWith('|') ? l.slice(1) : l;
        for (const part of cleanLine.split('||')) {
          rawTokens.push(part);
        }
      }
      if (rawTokens.length === 0) continue;

      // Expand row cells respecting activeRowspans from previous rows
      const rowCells = [];
      let colIdx = 0;
      let tokIdx = 0;
      while (tokIdx < rawTokens.length || (activeRowspans[colIdx] && activeRowspans[colIdx].remaining > 0)) {
        if (activeRowspans[colIdx] && activeRowspans[colIdx].remaining > 0) {
          rowCells[colIdx] = activeRowspans[colIdx].val;
          activeRowspans[colIdx].remaining--;
          colIdx++;
          continue;
        }
        const parsed = stripCellAttr(rawTokens[tokIdx++]);
        for (let c = 0; c < parsed.colspan; c++) {
          rowCells[colIdx] = parsed.content;
          if (parsed.rowspan > 1) {
            activeRowspans[colIdx] = { val: parsed.content, remaining: parsed.rowspan - 1 };
          }
          colIdx++;
        }
      }

      if (rowCells.length <= colMap.title) continue;

      const rawTitleCell = rowCells[colMap.title] || '';
      const cleanTitle = cleanDisplayTitle(stripWikiLinks(rawTitleCell));
      if (!cleanTitle || cleanTitle.length < 2 || cleanTitle.length > 70 || !hasLatin(cleanTitle)) continue;
      if (/^(?:title|film|release|ref|january|february|march|april|may|june|july|august|september|october|november|december|\d+)$/i.test(cleanTitle)) {
        continue;
      }
      // Reject accidental cast-list comma runs
      if ((cleanTitle.match(/,/g) || []).length >= 2) continue;

      const notesText = colMap.notes >= 0 ? stripWikiLinks(rowCells[colMap.notes] || '') : '';
      if (/\bdubbed\b/i.test(notesText)) continue;

      const yearFromRow =
        colMap.year >= 0 && /\b(19[3-9]\d|20[0-2]\d)\b/.test(rowCells[colMap.year] || '')
          ? Number((rowCells[colMap.year] || '').match(/\b(19[3-9]\d|20[0-2]\d)\b/)[1])
          : defaultYear;

      const extractNames = (idx) =>
        idx >= 0 && rowCells[idx]
          ? stripWikiLinks(rowCells[idx])
              .split(/,|\/|&|\band\b/i)
              .map((s) => normalizePerson(s.replace(/\([^)]*\)/g, '').trim()))
              .filter((s) => s.length >= 3 && s.length <= 40)
          : [];

      const cast = extractNames(colMap.cast);
      const directors = extractNames(colMap.director);
      const composers = extractNames(colMap.music);
      const studios =
        colMap.studio >= 0 && rowCells[colMap.studio]
          ? stripWikiLinks(rowCells[colMap.studio])
              .split(/,|\/|&/)
              .map((s) => normalizeStudio(s.trim()))
              .filter((s) => s.length >= 3 && s.length <= 45)
          : [];

      const wikiLinkMatch = rawTitleCell.match(/\[\[([^|\]]+)/);
      const linkedTitle = wikiLinkMatch ? wikiLinkMatch[1].trim() : '';
      const enSig = getEnSignal(linkedTitle);

      upsertFilm({
        title: cleanTitle,
        year: yearFromRow,
        sitelinks: enSig.length > 0 ? 2 : 1,
        langlinks: enSig.langlinks,
        wikiLen: enSig.length,
        enViews: enSig.views,
        hasEnWiki: enSig.length > 0,
        cast,
        directors,
        composers,
        studios,
      });
    }
  }
}

// ============================================================================
// 5. Essential Acronyms & Missing Credit Normalization ONLY (NO manual popularity/tiers!)
// ============================================================================
const ACRONYM_AND_CREDIT_ENRICHMENTS = [
  { title: 'RRR', year: 2022, aliases: ['rise roar revolt'], composers: ['M. M. Keeravani'], studios: ['DVV Entertainment'] },
  { title: 'Baahubali: The Beginning', year: 2015, aliases: ['baahubali', 'baahubali 1', 'bahubali', 'bahubali 1'], composers: ['M. M. Keeravani'], studios: ['Arka Media Works'] },
  { title: 'Baahubali 2: The Conclusion', year: 2017, aliases: ['baahubali 2', 'bahubali 2'], composers: ['M. M. Keeravani'], studios: ['Arka Media Works'] },
  { title: 'Pushpa: The Rise', year: 2021, aliases: ['pushpa', 'pushpa 1'], composers: ['Devi Sri Prasad'], studios: ['Mythri Movie Makers'] },
  { title: 'Pushpa 2: The Rule', year: 2024, aliases: ['pushpa 2', 'pushpa2'], composers: ['Devi Sri Prasad'], studios: ['Mythri Movie Makers'] },
  { title: 'Kalki 2898 AD', year: 2024, aliases: ['kalki', 'kalki 2898'], studios: ['Vyjayanthi Movies'] },
  { title: 'Ala Vaikunthapurramuloo', year: 2020, aliases: ['avpl', 'ala vaikuntapuramlo'], studios: ['Geetha Arts', 'Haarika & Hassine Creations'] },
  { title: 'Seethamma Vakitlo Sirimalle Chettu', year: 2013, aliases: ['svsc'], cast: ['Venkatesh', 'Mahesh Babu'], studios: ['Sri Venkateswara Creations'] },
  { title: 'Aadavari Matalaku Arthale Verule', year: 2007, aliases: ['amav'], cast: ['Venkatesh'] },
  { title: 'Nuvvu Naaku Nachav', year: 2001, aliases: ['nnn'], cast: ['Venkatesh'] },
  { title: 'Jagadeka Veerudu Athiloka Sundari', year: 1990, aliases: ['jvas', 'jagadeka veerudu'], cast: ['Chiranjeevi'], studios: ['Vyjayanthi Movies'] },
  { title: 'Sarileru Neekevvaru', year: 2020, aliases: ['slne'], composers: ['Devi Sri Prasad'], studios: ['Sri Venkateswara Creations'] },
  { title: 'F2: Fun and Frustration', year: 2019, aliases: ['f2', 'fun and frustration'], cast: ['Venkatesh'], composers: ['Devi Sri Prasad'], studios: ['Sri Venkateswara Creations'] },
  { title: 'F3: Fun and Frustration', year: 2022, aliases: ['f3'], cast: ['Venkatesh'], composers: ['Devi Sri Prasad'], studios: ['Sri Venkateswara Creations'] },
  { title: 'Kotha Bangaru Lokam', year: 2008, aliases: ['kbl'], studios: ['Sri Venkateswara Creations'] },
  { title: 'Pilla Nuvvu Leni Jeevitham', year: 2014, aliases: ['pnlj'], studios: ['Geetha Arts', 'Sri Venkateswara Creations'] },
  { title: 'Gauthamiputra Satakarni', year: 2017, aliases: ['gpsk'], cast: ['Nandamuri Balakrishna'] },
  { title: 'DJ: Duvvada Jagannadham', year: 2017, aliases: ['dj', 'duvvada jagannadham'], composers: ['Devi Sri Prasad'], studios: ['Sri Venkateswara Creations'] },
  { title: 'Middle Class Abbayi', year: 2017, aliases: ['mca'], composers: ['Devi Sri Prasad'], studios: ['Sri Venkateswara Creations'] },
  { title: 'Shankar Dada M.B.B.S', year: 2004, aliases: ['shankar dada mbbs', 'shankardada mbbs'], cast: ['Chiranjeevi'], composers: ['Devi Sri Prasad'], remakes: ['Hindi'] },
  { title: 'Khaidi No. 150', year: 2017, aliases: ['khaidi 150', 'khaidi no 150'], cast: ['Chiranjeevi'], composers: ['Devi Sri Prasad'], remakes: ['Tamil'] },
  { title: 'Andarivaadu', year: 2005, aliases: ['andarivadu'], cast: ['Chiranjeevi'], composers: ['Devi Sri Prasad'], studios: ['Geetha Arts'] },
  { title: 'Shankar Dada Zindabad', year: 2007, cast: ['Chiranjeevi'], composers: ['Devi Sri Prasad'] },
  { title: 'Oosaravelli', year: 2011, composers: ['Devi Sri Prasad'], cast: ['Jr. NTR'] },
  { title: 'Parama Veera Chakra', year: 2011, aliases: ['pvc'], cast: ['Nandamuri Balakrishna'] },
  { title: 'Okka Magaadu', year: 2008, aliases: ['okka magadu'], cast: ['Nandamuri Balakrishna'] },
  { title: 'Palnati Brahmanaidu', year: 2003, aliases: ['palnati brahma naidu'], cast: ['Nandamuri Balakrishna'] },
  { title: 'Bholaa Shankar', year: 2023, aliases: ['bhola shankar'], cast: ['Chiranjeevi'] },
  { title: '1: Nenokkadine', year: 2014, aliases: ['nenokkadine'], composers: ['Devi Sri Prasad'], cast: ['Mahesh Babu'] },
  { title: 'Sankarabharanam', year: 1980, aliases: ['shankarabharanam'], directors: ['K. Viswanath'] },
  { title: 'Swarna Kamalam', year: 1988, aliases: ['swarnakamalam'], cast: ['Venkatesh'], directors: ['K. Viswanath'] },
  { title: 'Alluda Majaka!', year: 1995, aliases: ['alluda majaka'], cast: ['Chiranjeevi'] },
  { title: '47 Rojulu', year: 1981, cast: ['Chiranjeevi'] },
];

for (const ov of ACRONYM_AND_CREDIT_ENRICHMENTS) {
  upsertFilm({
    title: ov.title,
    year: ov.year,
    aliases: ov.aliases || [],
    cast: ov.cast || [],
    directors: ov.directors || [],
    composers: ov.composers || [],
    studios: ov.studios || [],
    remakeOfLangs: ov.remakes || [],
  });
}

// ============================================================================
// 6. PURE INTERNET-SIGNAL POPULARITY FORMULA (Zero Manual Tier Overrides!)
// ============================================================================
function recencyDivisor(year) {
  if (!year) return 1.0;
  if (year >= 2025) return 4.2;
  if (year === 2024) return 3.6;
  if (year === 2023) return 2.4;
  if (year >= 2021) return 1.45;
  return 1.0;
}

function computePopularityFromSignals(film) {
  const enV = film.enViews || 0;
  const teV = film.teViews || 0;
  const ll = Math.max(film.langlinks || 0, film.sitelinks || 0);
  const wLen = film.wikiLen || 0;

  // Combine English Wikipedia (global + TFI online chatter) + Telugu Wikipedia views
  const rawTraffic = enV + 0.45 * teV;
  const adjTraffic = rawTraffic / recencyDivisor(film.year);
  const reachMult = 1 + Math.min(0.25, Math.max(0, ll - 3) * 0.03);
  const effectiveReach = adjTraffic * reachMult;

  if (adjTraffic <= 0) {
    // Films present only in yearly tables / unviewed stubs -> strictly Banisa archival tier
    const stubBase = 0.02 + Math.min(0.11, ll * 0.015 + Math.min(0.05, wLen / 60000));
    return Number(Math.min(0.15, stubBase).toFixed(2));
  }

  const logReach = Math.log10(Math.max(100, effectiveReach));
  const lenBoost = Math.min(1, Math.log10(Math.max(1000, wLen)) / 4.8);

  let pop;
  if (effectiveReach >= 140000) {
    // Routine (0.78–0.98)
    pop = 0.79 + Math.min(0.19, (logReach - 5.146) * 0.22 + (lenBoost - 0.75) * 0.04);
  } else if (effectiveReach >= 62000) {
    // Cinephile (0.50–0.77)
    pop = 0.51 + ((logReach - 4.792) / (5.146 - 4.792)) * 0.25;
  } else if (effectiveReach >= 19000) {
    // Cult Fan (0.20–0.49)
    pop = 0.21 + ((logReach - 4.279) / (4.792 - 4.279)) * 0.26;
  } else {
    // Banisa (0.02–0.19)
    pop = 0.02 + Math.max(0, (logReach - 2.3) / (4.279 - 2.3)) * 0.16;
  }

  return Math.max(0.02, Math.min(0.98, Number(pop.toFixed(2))));
}

const peopleIndexMap = new Map();
const peopleList = [];
function getPersonId(name) {
  if (!peopleIndexMap.has(name)) {
    peopleIndexMap.set(name, peopleList.length);
    peopleList.push(name);
  }
  return peopleIndexMap.get(name);
}

const studioIndexMap = new Map();
const studiosList = [];
function getStudioId(name) {
  if (!studioIndexMap.has(name)) {
    studioIndexMap.set(name, studiosList.length);
    studiosList.push(name);
  }
  return studioIndexMap.get(name);
}

const compiledFilms = [];
let idx = 0;
const tierStats = { routine: 0, cinephile: 0, cult: 0, banisa: 0 };

for (const film of filmsByKey.values()) {
  const pop = computePopularityFromSignals(film);
  if (pop >= 0.78) tierStats.routine++;
  else if (pop >= 0.50) tierStats.cinephile++;
  else if (pop >= 0.20) tierStats.cult++;
  else tierStats.banisa++;

  const pickCount = Math.max(1, Math.round(Math.pow(pop, 2) * 480));
  const cleanId =
    film.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32) +
    (film.year ? `-${film.year}` : `-${idx}`);
  idx++;

  compiledFilms.push({
    id: cleanId,
    title: film.title,
    ...(film.year ? { year: film.year } : {}),
    ...(film.aliases.size ? { aliases: Array.from(film.aliases).slice(0, 8) } : {}),
    popularity: pop,
    pickCount,
    ...(film.cast.size ? { cast: Array.from(film.cast).map(getPersonId) } : {}),
    ...(film.directors.size ? { directors: Array.from(film.directors).map(getPersonId) } : {}),
    ...(film.composers.size ? { composers: Array.from(film.composers).map(getPersonId) } : {}),
    ...(film.studios.size ? { studios: Array.from(film.studios).map(getStudioId) } : {}),
    ...(film.remakeOfLangs.size ? { remakeOfLangs: Array.from(film.remakeOfLangs) } : {}),
  });
}

// ============================================================================
// 7. Compile Non-Telugu Dubbed Database (5,250+ films)
// ============================================================================
const dubAltMap = new Map();
for (const r of wdNonTeluguAliases) {
  const id = r.film.value.split('/').pop();
  dubAltMap.set(id, r.alts.value.split('|').filter(Boolean));
}

const CURATED_DUBBED_EXTRAS = [
  { title: 'Anniyan', lang: 'Tamil', aliases: ['aparichitudu'] },
  { title: 'K.G.F: Chapter 1', lang: 'Kannada', aliases: ['kgf', 'kgf 1', 'kgf chapter 1'] },
  { title: 'K.G.F: Chapter 2', lang: 'Kannada', aliases: ['kgf 2', 'kgf chapter 2'] },
  { title: 'Kantara', lang: 'Kannada', aliases: ['kantara chapter 1'] },
  { title: 'Enthiran', lang: 'Tamil', aliases: ['robo', 'robot'] },
  { title: '2.0', lang: 'Tamil', aliases: ['robot 2', 'robo 2'] },
  { title: 'Pichaikkaran', lang: 'Tamil', aliases: ['bichagadu'] },
  { title: 'Singam', lang: 'Tamil', aliases: ['yamudu'] },
  { title: 'Nanban', lang: 'Tamil', aliases: ['snehithudu'] },
  { title: '7aum Arivu', lang: 'Tamil', aliases: ['7th sense', '7 aum arivu'] },
  { title: '7G Rainbow Colony', lang: 'Tamil', aliases: ['7g brindavan colony'] },
  { title: 'Indian', lang: 'Tamil', aliases: ['bharateeyudu'] },
  { title: 'Indian 2', lang: 'Tamil', aliases: ['bharateeyudu 2'] },
  { title: 'Padayappa', lang: 'Tamil', aliases: ['narasimha'] },
  { title: 'Kadhalan', lang: 'Tamil', aliases: ['premikudu'] },
  { title: 'Kaithi', lang: 'Tamil', aliases: ['khaidi 2019'] },
  { title: 'Ponniyin Selvan: I', lang: 'Tamil', aliases: ['ponniyin selvan', 'ps1', 'ps 1'] },
  { title: 'Ponniyin Selvan: II', lang: 'Tamil', aliases: ['ps2', 'ps 2'] },
  { title: 'Amaran', lang: 'Tamil' },
  { title: 'Vikram', lang: 'Tamil', aliases: ['vikram hitlist'] },
  { title: 'Jailer', lang: 'Tamil' },
  { title: 'Leo', lang: 'Tamil' },
  { title: 'Premalu', lang: 'Malayalam' },
  { title: 'Manjummel Boys', lang: 'Malayalam' },
  { title: 'Aavesham', lang: 'Malayalam' },
  { title: 'Maharaja', lang: 'Tamil' },
  { title: 'Coolie', lang: 'Tamil' },
  { title: 'Ghajini', lang: 'Tamil' },
];

const LANG_PRIORITY = { Tamil: 4, Kannada: 3, Malayalam: 2, Hindi: 1 };
const dubbedByNorm = new Map();

function addDubbed(entry) {
  const t = cleanDisplayTitle(entry.title);
  if (!hasLatin(t) || /^Q\d+$/.test(t)) return;
  const k = normKey(t);
  const prev = dubbedByNorm.get(k);
  const pScore = (LANG_PRIORITY[entry.lang] || 0) * 100 + (entry.sl || 0);
  const prevScore = prev ? (LANG_PRIORITY[prev.lang] || 0) * 100 + (prev.sl || 0) : -1;
  const mergedAliases = new Set([...(prev?.aliases || []), ...(entry.aliases || [])]);
  if (normKey(entry.title) !== k) mergedAliases.add(entry.title);

  if (!prev || pScore > prevScore) {
    dubbedByNorm.set(k, { title: t, lang: entry.lang, sl: entry.sl || 0, aliases: mergedAliases });
  } else {
    prev.aliases = mergedAliases;
  }
}

for (const row of wdNonTelugu) {
  const id = row.film.value.split('/').pop();
  addDubbed({
    title: row.filmLabel?.value || '',
    lang: row.langLabel?.value || '',
    sl: row.sl?.value ? Number(row.sl.value) : 0,
    aliases: dubAltMap.get(id) || [],
  });
}

for (const extra of CURATED_DUBBED_EXTRAS) {
  addDubbed({ title: extra.title, lang: extra.lang, sl: 50, aliases: extra.aliases || [] });
}

const compiledDubbed = Array.from(dubbedByNorm.values()).map((d) => ({
  title: d.title,
  lang: d.lang,
  ...(d.aliases.size ? { aliases: Array.from(d.aliases).slice(0, 6) } : {}),
}));

const catalog = {
  version: 3,
  generatedAt: new Date().toISOString(),
  people: peopleList,
  studios: studiosList,
  films: compiledFilms,
  dubbedFilms: compiledDubbed,
};

fs.writeFileSync(OUT_CATALOG, JSON.stringify(catalog));
const sizeKb = (fs.statSync(OUT_CATALOG).size / 1024).toFixed(1);

console.log(`Master catalog written (${sizeKb} KB):`, {
  films: compiledFilms.length,
  dubbedFilms: compiledDubbed.length,
  people: peopleList.length,
  studios: studiosList.length,
  tierStats,
});

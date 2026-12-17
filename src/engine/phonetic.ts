/**
 * Telugu cinema phonetic normalization & controlled fuzzy matcher.
 * Handles common Telugu-to-English transliteration variants:
 * aa->a, ee->i, oo->u, dh->d, th->t, bh->b, sh->s, gh->g, kh->k, ph->f,
 * repeated letters, punctuation, spaces, and acronyms (AVPL, SVSC, AMAV, NNN).
 */

export function normalizeBasic(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’`´]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeTeluguPhonetic(input: string): string {
  let s = normalizeBasic(input);
  if (!s) return '';

  // Remove spaces to catch "Kshana Kshanam" vs "Kshanakshanam", "Sita Ramam" vs "Sitaramam"
  s = s.replace(/\s+/g, '');

  // Collapse long vowels & transliteration pairs
  s = s
    .replace(/aa+/g, 'a')
    .replace(/ee+/g, 'i')
    .replace(/ii+/g, 'i')
    .replace(/oo+/g, 'u')
    .replace(/uu+/g, 'u')
    .replace(/dh/g, 'd')
    .replace(/th/g, 't')
    .replace(/bh/g, 'b')
    .replace(/gh/g, 'g')
    .replace(/kh/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/sh/g, 's')
    .replace(/zh/g, 'l')
    .replace(/ck/g, 'k')
    .replace(/w/g, 'v')
    .replace(/z/g, 's')
    .replace(/x/g, 'ks');

  // Collapse remaining repeated consecutive characters (e.g., nuvvu -> nuvu, kurraadu -> kuradu)
  s = s.replace(/(.)\1+/g, '$1');

  return s;
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const aChar = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = aChar === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

export function getAllowedEditDistance(normalizedLen: number): number {
  if (normalizedLen <= 3) return 0;
  if (normalizedLen <= 5) return 1;
  if (normalizedLen <= 9) return 2;
  return 3;
}

export function isFuzzyPhoneticMatch(query: string, target: string): { matched: boolean; distance: number } {
  const q = normalizeTeluguPhonetic(query);
  const t = normalizeTeluguPhonetic(target);

  if (!q || !t) return { matched: false, distance: Infinity };
  if (q === t) return { matched: true, distance: 0 };

  const minLen = Math.min(q.length, t.length);
  const maxLen = Math.max(q.length, t.length);

  // Prevent short acronyms or 2-3 letter queries from falsely matching longer words
  if (minLen <= 3) return { matched: false, distance: Infinity };

  const maxAllowed = getAllowedEditDistance(minLen);
  if (Math.abs(q.length - t.length) > maxAllowed) {
    return { matched: false, distance: Infinity };
  }

  const dist = levenshteinDistance(q, t);
  const ratio = dist / maxLen;

  if (dist <= maxAllowed && ratio <= 0.28) {
    return { matched: true, distance: dist };
  }

  return { matched: false, distance: dist };
}

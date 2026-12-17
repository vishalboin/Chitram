import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_1_EDITION, GLOBAL_DUBBED_TRAPS } from '../data/day1';
import { DAY_2_EDITION } from '../data/day2';
import { DAY_3_EDITION } from '../data/day3';
import { evaluateGuess } from './evaluator';
import { normalizeTeluguPhonetic } from './phonetic';
import {
  calculateCalibratedScore,
  formatWhatsAppShareText,
  getIstMidnightCountdown,
  getTierForScore,
} from './scoring';
import { getMasterCatalogStats } from './catalogEngine';
import { draftDynamicEdition, getDynamicCatalogPoolStats } from './dynamicCatalog';
import {
  buildRoundFromQuestion,
  getPartyReadyQuestions,
  getQuestionBank,
  getQuestionBankStats,
} from './questionBank';
import {
  getActiveDailyEdition,
  getDailyEditionByNumber,
  getIstEditionNumber,
} from './dailySchedule';
import { AnswerEntry } from '../types/game';

test('Day 1, Day 2 & Day 3 datasets have 7 rounds with 40+ unique valid answers each', () => {
  for (const edition of [DAY_1_EDITION, DAY_2_EDITION, DAY_3_EDITION]) {
    assert.equal(edition.rounds.length, 7);
    for (const round of edition.rounds) {
      assert.ok(
        round.answers.length >= 40,
        `Edition ${edition.editionCode} Round ${round.roundNumber} (${round.shortLabel}) has only ${round.answers.length} answers, expected >= 40`
      );
      const ids = new Set(round.answers.map((a) => a.id));
      assert.equal(ids.size, round.answers.length, `Duplicate IDs in round ${round.roundNumber}`);
      assert.ok(round.mostObviousPick.length > 0);
    }
  }
});

test('Telugu phonetic normalization collapses vowel & consonant variants and spaces', () => {
  assert.equal(
    normalizeTeluguPhonetic('Nuvvu Naaku Nachav'),
    normalizeTeluguPhonetic('Nuvu Naku Nachaav')
  );
  assert.equal(
    normalizeTeluguPhonetic('Sankranthiki Vasthunam'),
    normalizeTeluguPhonetic('Sankrantiki Vastunnam')
  );
  assert.equal(
    normalizeTeluguPhonetic('Kshana Kshanam'),
    normalizeTeluguPhonetic('Kshanakshanam')
  );
  assert.equal(
    normalizeTeluguPhonetic('Sankarabharanam'),
    normalizeTeluguPhonetic('Shankarabharanam')
  );
  assert.equal(
    normalizeTeluguPhonetic('Okato Number Kurraadu'),
    normalizeTeluguPhonetic('Okato Number Kurradu')
  );
});

test('Acronyms AVPL, SVSC, AMAV, NNN match their canonical entries', () => {
  const r1 = DAY_1_EDITION.rounds[0];
  const r4 = DAY_1_EDITION.rounds[3];

  const svsc = evaluateGuess('SVSC', r1, GLOBAL_DUBBED_TRAPS);
  assert.equal(svsc.valid, true);
  if (svsc.valid) assert.equal(svsc.entry.canonical, 'Seethamma Vakitlo Sirimalle Chettu');

  const amav = evaluateGuess('AMAV', r1, GLOBAL_DUBBED_TRAPS);
  assert.equal(amav.valid, true);
  if (amav.valid) assert.equal(amav.entry.canonical, 'Aadavari Matalaku Arthale Verule');

  const nnn = evaluateGuess('NNN', r1, GLOBAL_DUBBED_TRAPS);
  assert.equal(nnn.valid, true);
  if (nnn.valid) assert.equal(nnn.entry.canonical, 'Nuvvu Naaku Nachav');

  const avpl = evaluateGuess('AVPL', r4, GLOBAL_DUBBED_TRAPS);
  assert.equal(avpl.valid, true);
  if (avpl.valid) assert.equal(avpl.entry.canonical, 'Ala Vaikunthapurramuloo');
});

test('Trap detection catches dubbed films, wrong year, wrong word count, and movie-vs-character', () => {
  const r1 = DAY_1_EDITION.rounds[0];
  const r3 = DAY_1_EDITION.rounds[2];
  const r5 = DAY_1_EDITION.rounds[4];
  const r6 = DAY_1_EDITION.rounds[5];
  const r7 = DAY_1_EDITION.rounds[6];

  const dubbed1 = evaluateGuess('Aparichitudu', r1, GLOBAL_DUBBED_TRAPS);
  assert.equal(dubbed1.valid, false);
  if (!dubbed1.valid) {
    assert.equal(dubbed1.isTrap, true);
    assert.match(dubbed1.reason, /not original Telugu/i);
  }

  const dubbed2 = evaluateGuess('KGF', r1, GLOBAL_DUBBED_TRAPS);
  assert.equal(dubbed2.valid, false);
  if (!dubbed2.valid) {
    assert.equal(dubbed2.isTrap, true);
    assert.match(dubbed2.reason, /not original Telugu/i);
  }

  const twoWords = evaluateGuess('Sarileru Neekevvaru', r3, GLOBAL_DUBBED_TRAPS);
  assert.equal(twoWords.valid, false);
  if (!twoWords.valid) {
    assert.equal(twoWords.isTrap, true);
    assert.match(twoWords.reason, /2 words/i);
  }

  const wrongLetter = evaluateGuess('Pokiri', r3, GLOBAL_DUBBED_TRAPS);
  assert.equal(wrongLetter.valid, false);
  if (!wrongLetter.valid) {
    assert.match(wrongLetter.reason, /"S"/);
  }

  const movieNotChar = evaluateGuess('Race Gurram', r5, GLOBAL_DUBBED_TRAPS);
  assert.equal(movieNotChar.valid, false);
  if (!movieNotChar.valid) {
    assert.equal(movieNotChar.isTrap, true);
    assert.match(movieNotChar.reason, /character/i);
  }

  const pushpa2 = evaluateGuess('Pushpa 2', r6, GLOBAL_DUBBED_TRAPS);
  assert.equal(pushpa2.valid, false);
  if (!pushpa2.valid) {
    assert.equal(pushpa2.isTrap, true);
    assert.match(pushpa2.reason, /2024.*2025 releases only/i);
  }

  const hindiRemake = evaluateGuess('Vakeel Saab', r7, GLOBAL_DUBBED_TRAPS);
  assert.equal(hindiRemake.valid, false);
  if (!hindiRemake.valid) {
    assert.equal(hindiRemake.isTrap, true);
    assert.match(hindiRemake.reason, /Tamil or Malayalam/i);
  }
});

test('Data-driven internet-signal formula anchors blockbusters in Routine, popular favorites in Cinephile, cult/trolled in Cult Fan, and obscure cuts in Banisa', () => {
  const r1 = DAY_1_EDITION.rounds[0];
  const r2 = DAY_1_EDITION.rounds[1];
  const r3 = DAY_1_EDITION.rounds[2];

  // High-traffic blockbusters (50-250)
  for (const [guess, round] of [
    ['F2', r1],
    ['RRR', r2],
    ['Salaar', r3],
  ] as const) {
    const res = evaluateGuess(guess, round, GLOBAL_DUBBED_TRAPS);
    assert.equal(res.valid, true);
    if (res.valid) assert.equal(res.tier, 'routine', `${guess} should be Routine, got ${res.tier}`);
  }

  // Mid-high traffic favorites (251-550) — must stay well above Banisa even with 0 live picks
  const kshana = evaluateGuess('Kshana Kshanam', r2, GLOBAL_DUBBED_TRAPS);
  assert.equal(kshana.valid, true);
  if (kshana.valid) assert.equal(kshana.tier, 'cinephile');

  const kshanaZeroLive = calculateCalibratedScore(
    { ...r2.answers.find((a) => a.canonical === 'Kshana Kshanam')!, pickCount: 0 },
    r2
  );
  assert.ok(kshanaZeroLive.score <= 650, `Expected Kshana Kshanam zero-live <= 650, got ${kshanaZeroLive.score}`);

  const sankara = evaluateGuess('Sankarabharanam', r3, GLOBAL_DUBBED_TRAPS);
  assert.equal(sankara.valid, true);
  if (sankara.valid) assert.equal(sankara.tier, 'cinephile');

  // Cult / meme / niche classics (551-850)
  for (const [guess, round] of [
    ['Swarna Kamalam', r1],
    ['Shadow', r1],
    ['Sontham', r3],
    ['Satyam', r3],
  ] as const) {
    const res = evaluateGuess(guess, round, GLOBAL_DUBBED_TRAPS);
    assert.equal(res.valid, true);
    if (res.valid) assert.equal(res.tier, 'cult', `${guess} should be Cult Fan, got ${res.tier}`);
  }

  // Low-recall deep archival cuts (851-1000)
  for (const [guess, round] of [
    ['Ajeyudu', r1],
    ['Samanyudu', r3],
  ] as const) {
    const res = evaluateGuess(guess, round, GLOBAL_DUBBED_TRAPS);
    assert.equal(res.valid, true);
    if (res.valid) assert.equal(res.tier, 'banisa', `${guess} should be Banisa, got ${res.tier}`);
  }
});

test('Per-prompt maxTier ceiling caps tight pools (no forced Banisa)', () => {
  const obscureEntry: AnswerEntry = {
    id: 'test-deep',
    canonical: 'Bobby',
    baselinePopularity: 0.02,
    pickCount: 1,
  };
  const cappedPrompt = {
    maxTier: 'cult' as const,
    answers: [
      { id: 'top', canonical: 'Pokiri', baselinePopularity: 0.99, pickCount: 500 },
      obscureEntry,
    ],
  };
  const result = calculateCalibratedScore(obscureEntry, cappedPrompt);
  assert.equal(result.score, 850);
  assert.equal(result.tier, 'cult');
  assert.equal(getTierForScore(0), 'assam');
});

test('IST midnight countdown formats cleanly in HH:MM:SS', () => {
  // 18:29:55 UTC === 23:59:55 IST -> 00:00:05 remaining
  const fiveSecBeforeIstMidnight = new Date('2026-05-01T18:29:55.000Z');
  const cd = getIstMidnightCountdown(fiveSecBeforeIstMidnight);
  assert.equal(cd.formatted, '00:00:05');

  // 18:30:00 UTC === 00:00:00 IST -> 24:00:00 or 00:00:00? 24h remaining -> 24:00:00
  const exactIstMidnight = new Date('2026-05-01T18:30:00.000Z');
  const cd2 = getIstMidnightCountdown(exactIstMidnight);
  assert.equal(cd2.hours, 24);
});

test('WhatsApp share text is compact, spoiler-free, and stamps 35MM Archival Cut when unlocked', () => {
  const text = formatWhatsAppShareText(
    {
      editionNumber: 1,
      completedAtIso: '2026-05-01T00:00:00Z',
      totalScore: 4650,
      archivalCut: true,
      results: [
        { roundNumber: 1, promptId: '1', shortLabel: 'R1', prompt: '', status: 'answered', userInput: 'Ajeyudu', score: 940, tier: 'banisa', timeRemainingMs: 12000, mostObviousPick: 'F2', attempts: 1 },
        { roundNumber: 2, promptId: '2', shortLabel: 'R2', prompt: '', status: 'timeout', userInput: '', score: 0, tier: 'assam', timeRemainingMs: 0, mostObviousPick: 'RRR', attempts: 0 },
      ],
    },
    '#001'
  );
  assert.match(text, /చిత్రం · CHITRAM #001/);
  assert.match(text, /🫡🚂/);
  assert.match(text, /35MM ARCHIVAL CUT/);
  assert.doesNotMatch(text, /Ajeyudu/);
});

test('Day 2 edition validates traps, one-word A constraint, and data-driven cultural tiers', () => {
  const [r1, r2, r3, , r5, r6, r7] = DAY_2_EDITION.rounds;

  // Routine blockbusters
  const akhanda = evaluateGuess('Akhanda', r1, GLOBAL_DUBBED_TRAPS);
  assert.equal(akhanda.valid, true);
  if (akhanda.valid) assert.equal(akhanda.tier, 'routine');

  const indra = evaluateGuess('Indra', r7, GLOBAL_DUBBED_TRAPS);
  assert.equal(indra.valid, true);
  if (indra.valid) assert.equal(indra.tier, 'routine');

  // Popular Chiranjeevi hits calibrated via internet traffic -> Cinephile
  for (const cineMega of ['Anji', 'Tagore']) {
    const res = evaluateGuess(cineMega, r7, GLOBAL_DUBBED_TRAPS);
    assert.equal(res.valid, true);
    if (res.valid) {
      assert.equal(res.tier, 'cinephile', `Expected ${cineMega} in Chiranjeevi round to be Cinephile, got ${res.tier} (${res.score})`);
    }
  }

  // Cult classics AND regularly trolled meme favorites -> Cult Fan (551–850)
  for (const cultTitle of [
    'Bhairava Dweepam',
    'Okka Magaadu',
    'Parama Veera Chakra',
  ]) {
    const res = evaluateGuess(cultTitle, r1, GLOBAL_DUBBED_TRAPS);
    assert.equal(res.valid, true, `Expected ${cultTitle} to match Balakrishna round`);
    if (res.valid) {
      assert.equal(res.tier, 'cult', `Expected ${cultTitle} to be Cult Fan, got ${res.tier} (${res.score})`);
    }
  }

  // True low-recall archival Balakrishna & Chiranjeevi cuts -> Banisa (851–1,000)
  const tatamma = evaluateGuess('Tatamma Kala', r1, GLOBAL_DUBBED_TRAPS);
  assert.equal(tatamma.valid, true);
  if (tatamma.valid) assert.equal(tatamma.tier, 'banisa');

  const deepMega = evaluateGuess('47 Rojulu', r7, GLOBAL_DUBBED_TRAPS);
  assert.equal(deepMega.valid, true);
  if (deepMega.valid) assert.equal(deepMega.tier, 'banisa');

  const multiWordA = evaluateGuess('Ala Vaikunthapurramuloo', r3, GLOBAL_DUBBED_TRAPS);
  assert.equal(multiWordA.valid, false);
  if (!multiWordA.valid) assert.equal(multiWordA.isTrap, true);

  for (const [guess, round] of [
    ['Aithe', r3],
    ['Double iSmart', r6],
    ['Bholaa Shankar', r7],
    ['Alluda Majaka', r7],
    ['Andarivaadu', r7],
  ] as const) {
    const res = evaluateGuess(guess, round, GLOBAL_DUBBED_TRAPS);
    assert.equal(res.valid, true);
    if (res.valid) {
      assert.equal(res.tier, 'cult', `Expected ${guess} to be Cult Fan, got ${res.tier} (${res.score})`);
    }
  }

  const actorNotVillain = evaluateGuess('Sonu Sood', r5, GLOBAL_DUBBED_TRAPS);
  assert.equal(actorNotVillain.valid, false);
  if (!actorNotVillain.valid) assert.match(actorNotVillain.reason, /character/i);

  const wrongYear = evaluateGuess('Salaar', r6, GLOBAL_DUBBED_TRAPS);
  assert.equal(wrongYear.valid, false);
  if (!wrongYear.valid) assert.match(wrongYear.reason, /2023/i);

  for (const round of [r2, r3, r7]) {
    const res = evaluateGuess('andarivadu', round, GLOBAL_DUBBED_TRAPS);
    assert.equal(res.valid, true, `Expected andarivadu to match in round ${round.roundNumber}`);
    if (res.valid) {
      assert.equal(res.entry.canonical, 'Andarivaadu');
      assert.equal(res.tier, 'cult');
    }
  }
});

test('Master Telugu Cinema Catalog packs 8,700+ Telugu films, 5,200+ dubbed films, and deep filmography cuts', () => {
  const stats = getMasterCatalogStats();
  assert.ok(stats.teluguFilms >= 8700, `Expected >= 8700 Telugu films, got ${stats.teluguFilms}`);
  assert.ok(stats.dubbedFilms >= 5200, `Expected >= 5200 dubbed films, got ${stats.dubbedFilms}`);
  assert.ok(stats.people >= 10000);
  assert.ok(stats.studios >= 8000);

  // Hydrated rounds pull deep filmographies well beyond curated 45-item seeds
  const d1Venky = DAY_1_EDITION.rounds[0];
  const d2Balayya = DAY_2_EDITION.rounds[0];
  const d2Dsp = DAY_2_EDITION.rounds[1];
  const d2Year2024 = DAY_2_EDITION.rounds[5];
  const d2Mega = DAY_2_EDITION.rounds[6];

  assert.ok(d1Venky.answers.length >= 80);
  assert.ok(d2Balayya.answers.length >= 110);
  assert.ok(d2Dsp.answers.length >= 90);
  assert.ok(d2Year2024.answers.length >= 250);
  assert.ok(d2Mega.answers.length >= 140);

  // Deep catalog-only films validate accurately (e.g. Surya IPS 1991, Prematho Raa 2001, Bhalevadivi Basu, Aapadbandhavudu)
  const suryaIps = evaluateGuess('Surya IPS', d1Venky, GLOBAL_DUBBED_TRAPS);
  assert.equal(suryaIps.valid, true);
  if (suryaIps.valid) assert.equal(suryaIps.entry.year, 1991);

  const prematho = evaluateGuess('Prematho Raa', d1Venky, GLOBAL_DUBBED_TRAPS);
  assert.equal(prematho.valid, true);
  if (prematho.valid) assert.equal(prematho.entry.year, 2001);

  const bhale = evaluateGuess('Bhalevadivi Basu', d2Balayya, GLOBAL_DUBBED_TRAPS);
  assert.equal(bhale.valid, true);

  const aapad = evaluateGuess('Aapadbandhavudu', d2Mega, GLOBAL_DUBBED_TRAPS);
  assert.equal(aapad.valid, true);

  // Unlisted dubbed films from 5,251-film catalog trigger concise non-Telugu feedback
  for (const title of ['Mersal', 'Theri', 'Kumbalangi Nights', 'Dangal']) {
    const res = evaluateGuess(title, d2Balayya, GLOBAL_DUBBED_TRAPS);
    assert.equal(res.valid, false, `Expected ${title} to be flagged as dubbed`);
    if (!res.valid) {
      assert.equal(res.isTrap, true);
      assert.match(res.reason, /not original Telugu/i);
    }
  }

  // Smart catalog mismatch gives non-spoiler feedback for wrong-prompt Telugu films
  const okkaduInNbk = evaluateGuess('Okkadu', d2Balayya, GLOBAL_DUBBED_TRAPS);
  assert.equal(okkaduInNbk.valid, false);
  if (!okkaduInNbk.valid) {
    assert.equal(okkaduInNbk.isTrap, true);
    assert.match(okkaduInNbk.reason, /doesn’t star Nandamuri Balakrishna/i);
  }

  const okkaduIn2024 = evaluateGuess('Okkadu', d2Year2024, GLOBAL_DUBBED_TRAPS);
  assert.equal(okkaduIn2024.valid, false);
  if (!okkaduIn2024.valid) {
    assert.equal(okkaduIn2024.isTrap, true);
    assert.match(okkaduIn2024.reason, /2003.*2024 releases only/i);
  }
});

test('Day 3 edition validates all 7 rounds, Prema/Love title theme, 2000s era, heroine characters, and director mismatches', () => {
  assert.equal(DAY_3_EDITION.editionNumber, 3);
  assert.equal(DAY_3_EDITION.editionCode, '#003');
  const [r1, r2, r3, r4, r5, r6, r7] = DAY_3_EDITION.rounds;

  assert.ok(r1.answers.length >= 90, `Expected Nagarjuna >= 90 films, got ${r1.answers.length}`);
  assert.ok(r2.answers.length >= 180, `Expected Mani Sharma >= 180 films, got ${r2.answers.length}`);
  assert.ok(r3.answers.length >= 180, `Expected One-word M >= 180 films, got ${r3.answers.length}`);
  assert.ok(r4.answers.length >= 120, `Expected Prema/Love >= 120 films, got ${r4.answers.length}`);
  assert.ok(r5.answers.length >= 45, `Expected Heroines >= 45 characters, got ${r5.answers.length}`);
  assert.ok(r6.answers.length >= 500, `Expected 2000s Era >= 500 films, got ${r6.answers.length}`);
  assert.ok(r7.answers.length >= 90, `Expected K. Raghavendra Rao >= 90 films, got ${r7.answers.length}`);

  // Routine & Cinephile & Cult & Banisa answers
  const oopiri = evaluateGuess('Oopiri', r1, GLOBAL_DUBBED_TRAPS);
  assert.equal(oopiri.valid, true);
  if (oopiri.valid) assert.equal(oopiri.tier, 'routine');

  const pokiri = evaluateGuess('Pokiri', r2, GLOBAL_DUBBED_TRAPS);
  assert.equal(pokiri.valid, true);
  if (pokiri.valid) assert.equal(pokiri.tier, 'routine');

  const magadheera = evaluateGuess('Magadheera', r3, GLOBAL_DUBBED_TRAPS);
  assert.equal(magadheera.valid, true);
  if (magadheera.valid) assert.equal(magadheera.tier, 'routine');

  const tholiprema = evaluateGuess('Tholi Prema', r4, GLOBAL_DUBBED_TRAPS);
  assert.equal(tholiprema.valid, true);
  if (tholiprema.valid) assert.equal(tholiprema.tier, 'routine');

  const hundredLove = evaluateGuess('100% Love', r4, GLOBAL_DUBBED_TRAPS);
  assert.equal(hundredLove.valid, true);

  const hasini = evaluateGuess('Hasini', r5, GLOBAL_DUBBED_TRAPS);
  assert.equal(hasini.valid, true);
  if (hasini.valid) assert.equal(hasini.tier, 'routine');

  const saroja = evaluateGuess('Saroja', r5, GLOBAL_DUBBED_TRAPS);
  assert.equal(saroja.valid, true);
  if (saroja.valid) assert.equal(saroja.tier, 'banisa');

  const pokiri2000s = evaluateGuess('Pokiri', r6, GLOBAL_DUBBED_TRAPS);
  assert.equal(pokiri2000s.valid, true);
  if (pokiri2000s.valid) assert.equal(pokiri2000s.tier, 'routine');

  const jvas = evaluateGuess('JVAS', r7, GLOBAL_DUBBED_TRAPS);
  assert.equal(jvas.valid, true);
  if (jvas.valid) assert.equal(jvas.entry.canonical, 'Jagadeka Veerudu Athiloka Sundari');

  // Deep catalog-only & archival checks
  const ravana = evaluateGuess('Ravana Brahma', r7, GLOBAL_DUBBED_TRAPS);
  assert.equal(ravana.valid, true);
  if (ravana.valid) assert.equal(ravana.tier, 'banisa');

  // Smart traps & catalog mismatch checks
  const multiWordM = evaluateGuess('Mathu Vadalara', r3, GLOBAL_DUBBED_TRAPS);
  assert.equal(multiWordM.valid, false);
  if (!multiWordM.valid) assert.equal(multiWordM.isTrap, true);

  const bommarilluNotLoveWord = evaluateGuess('Bommarillu', r4, GLOBAL_DUBBED_TRAPS);
  assert.equal(bommarilluNotLoveWord.valid, false);
  if (!bommarilluNotLoveWord.valid) assert.equal(bommarilluNotLoveWord.isTrap, true);

  const actressNotChar = evaluateGuess('Samantha', r5, GLOBAL_DUBBED_TRAPS);
  assert.equal(actressNotChar.valid, false);
  if (!actressNotChar.valid) assert.match(actressNotChar.reason, /character/i);

  const rrrNot2000s = evaluateGuess('RRR', r6, GLOBAL_DUBBED_TRAPS);
  assert.equal(rrrNot2000s.valid, false);
  if (!rrrNot2000s.valid) assert.match(rrrNot2000s.reason, /2000–2009/);

  const wrongDirector = evaluateGuess('Pokiri', r7, GLOBAL_DUBBED_TRAPS);
  assert.equal(wrongDirector.valid, false);
  if (!wrongDirector.valid) {
    assert.equal(wrongDirector.isTrap, true);
    assert.match(wrongDirector.reason, /directed by Puri Jagannadh/i);
  }
});

test('Dynamic catalog engine drafts crowd-accessible 7-reel editions without rare composers, studios, or single-year prompts', () => {
  const poolStats = getDynamicCatalogPoolStats();
  assert.ok(poolStats.totalTemplates >= 80, `Expected >= 80 accessible templates, got ${poolStats.totalTemplates}`);

  const bannedComposers = [
    'Vidyasagar',
    'Sai Karthik',
    'S. Rajeswara Rao',
    'Ghantasala',
    'K. V. Mahadevan',
    'K. Chakravarthy',
    'Vandemataram Srinivas',
  ];

  const t0 = performance.now();
  const draftA1 = draftDynamicEdition({ seed: 'RL-PARTY1' });
  const draftA2 = draftDynamicEdition({ seed: 'RL-PARTY1' });
  const draftB = draftDynamicEdition({ seed: 'RL-PARTY2', excludeKeys: draftA1.promptKeys });
  const elapsedMs = performance.now() - t0;

  assert.ok(elapsedMs < 250, `Dynamic drafting took too long: ${elapsedMs.toFixed(1)}ms`);

  // Exact deterministic parity for Party Reel links (?reel=RL-PARTY1)
  assert.equal(draftA1.edition.editionNumber, 0);
  assert.equal(draftA1.edition.editionCode, '#RL-PARTY1');
  assert.equal(draftA1.edition.rounds.length, 7);
  assert.deepEqual(
    draftA1.edition.rounds.map((r) => r.prompt),
    draftA2.edition.rounds.map((r) => r.prompt)
  );

  // Exclude keys prevent back-to-back repeats
  for (const key of draftB.promptKeys) {
    assert.equal(draftA1.promptKeys.includes(key), false, `Draft B repeated ${key}`);
  }

  // Verify 25 random drafted seeds never emit single-year, studio, or obscure composer prompts
  for (let i = 0; i < 25; i++) {
    const draft = i === 0 ? draftA1 : i === 1 ? draftB : draftDynamicEdition({ seed: `CHECK-${i}` });
    for (const r of draft.edition.rounds) {
      assert.ok(r.answers.length >= 7, `Dynamic round ${r.shortLabel} has too few answers: ${r.answers.length}`);
      assert.ok(r.mostObviousPick.length > 0);
      assert.equal(r.catalogQuery?.year, undefined, `Should not generate hard single-year question: ${r.prompt}`);
      assert.equal(r.catalogQuery?.studio, undefined, `Should not generate hard studio question: ${r.prompt}`);
      for (const banned of bannedComposers) {
        assert.notEqual(r.catalogQuery?.composer, banned, `Should not generate rare composer question: ${banned}`);
      }
      const res = evaluateGuess(r.mostObviousPick, r, GLOBAL_DUBBED_TRAPS);
      assert.equal(res.valid, true, `mostObviousPick ${r.mostObviousPick} should validate in ${r.shortLabel}`);
    }
  }
});

test('IST daily edition scheduler maps Dec 15-17 IST to #001-#003 and auto-drafts unique #004+ editions at midnight IST', () => {
  // 2026-12-17 00:05 IST == 2026-12-16 18:35 UTC -> Edition #003
  const dec17IstMorning = new Date('2026-12-16T18:35:00.000Z');
  assert.equal(getIstEditionNumber(dec17IstMorning), 3);
  assert.equal(getActiveDailyEdition(dec17IstMorning).editionCode, '#003');

  // 2026-12-17 23:55 IST == 2026-12-17 18:25 UTC -> still Edition #003
  const dec17IstNight = new Date('2026-12-17T18:25:00.000Z');
  assert.equal(getIstEditionNumber(dec17IstNight), 3);

  // 10 minutes later -> 2026-12-18 00:05 IST == 2026-12-17 18:35 UTC -> auto-rolls to Edition #004!
  const dec18IstMidnight = new Date('2026-12-17T18:35:00.000Z');
  assert.equal(getIstEditionNumber(dec18IstMidnight), 4);

  const ed4 = getActiveDailyEdition(dec18IstMidnight);
  const ed5 = getDailyEditionByNumber(5);
  const ed6 = getDailyEditionByNumber(6);

  assert.equal(ed4.editionNumber, 4);
  assert.equal(ed4.editionCode, '#004');
  assert.equal(ed5.editionCode, '#005');
  assert.equal(ed6.editionCode, '#006');
  assert.equal(ed4.rounds.length, 7);

  // Deterministic across separate lookups
  assert.deepEqual(
    ed4.rounds.map((r) => r.prompt),
    getDailyEditionByNumber(4).rounds.map((r) => r.prompt)
  );

  // Zero prompt overlap between adjacent dynamic days #004 and #005, and #005 and #006
  const prompts4 = new Set(ed4.rounds.map((r) => r.prompt));
  const prompts5 = new Set(ed5.rounds.map((r) => r.prompt));
  const prompts6 = new Set(ed6.rounds.map((r) => r.prompt));
  for (const p of prompts5) {
    assert.equal(prompts4.has(p), false, `Edition #005 repeated prompt from #004: ${p}`);
  }
  for (const p of prompts6) {
    assert.equal(prompts5.has(p), false, `Edition #006 repeated prompt from #005: ${p}`);
  }
});

test('Unified Puffer-Party Question Bank packs 225+ pure movie-title prompts with zero examples, composers, directors, vintage actors, or 1-word letter limits', () => {
  const bank = getQuestionBank();
  const stats = getQuestionBankStats();
  const partyReady = getPartyReadyQuestions(25);

  assert.ok(stats.totalQuestions >= 225, `Expected >= 225 prompts, got ${stats.totalQuestions}`);
  assert.ok(partyReady.length >= 200, `Expected >= 200 party-ready prompts (>=25 answers), got ${partyReady.length}`);

  const bannedVintage = ['Savitri', 'Sobhan Babu', 'Shobhan Babu', 'N. T. Rama Rao', 'Akkineni Nageswara Rao', 'Krishna'];

  for (const entry of bank) {
    // Zero examples in prompts or placeholders
    assert.equal(/e\.g\.|for example/i.test(entry.prompt), false, `Prompt leaked example: ${entry.prompt}`);
    assert.equal(/e\.g\.|for example/i.test(entry.placeholder), false, `Placeholder leaked example: ${entry.placeholder}`);
    // Zero music directors, film directors, production studios, or single-year traps
    assert.equal(entry.query.composer, undefined, `Should not include music director: ${entry.key}`);
    assert.equal(entry.query.director, undefined, `Should not include film director: ${entry.key}`);
    assert.equal(entry.query.studio, undefined, `Should not include studio: ${entry.key}`);
    assert.equal(entry.query.year, undefined, `Should not include fragile single year: ${entry.key}`);
    // Starting-letter rounds must NOT restrict to 1-word titles
    if (entry.subType === 'starting-letter') {
      assert.equal(entry.constraints?.maxWords, undefined, `Starting letter should not limit maxWords: ${entry.key}`);
    }
    // No vintage actors as prompts
    if (entry.query.actor) {
      assert.equal(bannedVintage.includes(entry.query.actor), false, `Vintage actor should not be prompted: ${entry.query.actor}`);
    }
    // Every prompt builds cleanly and validates its own mostObviousPick
    const round = buildRoundFromQuestion(entry, entry.reelSlot);
    assert.ok(round !== null, `Question failed to build (below minAnswers): ${entry.key}`);
    if (round) {
      const check = evaluateGuess(round.mostObviousPick, round, GLOBAL_DUBBED_TRAPS);
      assert.equal(check.valid, true, `Top pick "${round.mostObviousPick}" failed for ${entry.key}`);
    }
  }

  // Regression: Kick must pass Hero is a police officer, and original Telugu films colliding
  // with Hindi/Tamil remakes must never be falsely flagged as "not original Telugu"
  const copEntry = bank.find((q) => q.key === 'role:cop');
  assert.ok(copEntry);
  const copRound = buildRoundFromQuestion(copEntry!, 5)!;
  const kickCop = evaluateGuess('Kick', copRound, GLOBAL_DUBBED_TRAPS);
  assert.equal(kickCop.valid, true, 'Kick should validate as a cop-hero Telugu film');

  const horrorEntry = bank.find((q) => q.key === 'genre:horror')!;
  const horrorRound = buildRoundFromQuestion(horrorEntry, 3)!;
  const kickInHorror = evaluateGuess('Kick', horrorRound, GLOBAL_DUBBED_TRAPS);
  assert.equal(kickInHorror.valid, false);
  if (!kickInHorror.valid) {
    assert.equal(/not original Telugu/i.test(kickInHorror.reason), false, 'Kick must never be flagged as non-Telugu');
  }

  // Regression: Ghost duplicate records (Baahubali: The Conclusion, Pushpa, Devara, Duvvada Jagannadham)
  // must fold into their canonical blockbuster entries and score Casual Audience (routine), never Banisa/Cult!
  const prabhasEntry = bank.find((q) => q.key === 'star:Prabhas')!;
  const prabhasRound = buildRoundFromQuestion(prabhasEntry, 1)!;
  const baahubaliCheck = evaluateGuess('Bahubali The conclusion', prabhasRound, GLOBAL_DUBBED_TRAPS);
  assert.equal(baahubaliCheck.valid, true);
  if (baahubaliCheck.valid) {
    assert.equal(baahubaliCheck.entry.canonical, 'Baahubali 2: The Conclusion');
    assert.equal(baahubaliCheck.tier, 'routine');
  }

  const aaEntry = bank.find((q) => q.key === 'star:Allu Arjun')!;
  const aaRound = buildRoundFromQuestion(aaEntry, 1)!;
  const pushpaCheck = evaluateGuess('Pushpa', aaRound, GLOBAL_DUBBED_TRAPS);
  assert.equal(pushpaCheck.valid, true);
  if (pushpaCheck.valid) {
    assert.equal(pushpaCheck.entry.canonical, 'Pushpa: The Rise');
    assert.equal(pushpaCheck.tier, 'routine');
  }

  const djCheck = evaluateGuess('Duvvada Jagannadham', aaRound, GLOBAL_DUBBED_TRAPS);
  assert.equal(djCheck.valid, true);
  if (djCheck.valid) {
    assert.equal(djCheck.entry.canonical, 'DJ: Duvvada Jagannadham');
    assert.equal(djCheck.tier, 'routine');
  }
});



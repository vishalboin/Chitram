import { DailyEdition, TrapEntry } from '../types/game';
import { hydrateEditionWithCatalog } from '../engine/catalogEngine';

export const ARCHIVAL_TFI_QUOTES: { quote: string; film: string; year: number }[] = [
  {
    quote: '“Cinema anedi oka kala kadu… adi manushula kalalaku roopam.”',
    film: 'K. Viswanath · Archival Note',
    year: 1980,
  },
  {
    quote: '“Eppudu vacchamannadi kadannayya… bullet diginda leda.”',
    film: 'Pokiri',
    year: 2006,
  },
  {
    quote: '“Nenu okkasari commit ayithe naa maata nene vinanu.”',
    film: 'Pokiri',
    year: 2006,
  },
  {
    quote: '“Aakali vesinappudu annam, cinema chusinappudu applause — rendu aagavu.”',
    film: '35mm Projection Booth Ledger',
    year: 1992,
  },
  {
    quote: '“Manishi ante ne manchodu… cinema ante ne jeevitham.”',
    film: 'Seethamma Vakitlo Sirimalle Chettu',
    year: 2013,
  },
  {
    quote: '“Raja, cinema hall lo lights aaripoyinappude nijamaina velugu modalavuthundi.”',
    film: 'Sudarshan 35mm · RTC X Roads',
    year: 1987,
  },
];

/**
 * Global non-Telugu dubbed film traps that trigger sharp inline quips without ending the round.
 */
export const GLOBAL_DUBBED_TRAPS: TrapEntry[] = [
  {
    terms: ['aparichitudu', 'anniyan'],
    message: 'Aparichitudu is Tamil dubbed (Anniyan) — Original Telugu only!',
  },
  {
    terms: ['kgf', 'kgf 1', 'kgf 2', 'kgf chapter 1', 'kgf chapter 2'],
    message: 'KGF is Kannada dubbed — Original Telugu only!',
  },
  {
    terms: ['kantara', 'kantara chapter 1'],
    message: 'Kantara is Kannada dubbed — Original Telugu only!',
  },
  {
    terms: ['vikram', 'vikram hitlist'],
    message: 'Vikram is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['jailer'],
    message: 'Jailer is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['leo'],
    message: 'Leo is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['robot', 'robo', 'enthiran', '2.0'],
    message: 'Robo / Enthiran is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['sivaji', 'sivaji the boss', 'shivaji'],
    message: 'Sivaji: The Boss is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['ponniyin selvan', 'ps1', 'ps2', 'ps 1', 'ps 2'],
    message: 'Ponniyin Selvan is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['premalu'],
    message: 'Premalu is Malayalam dubbed — Original Telugu only!',
  },
  {
    terms: ['manjummel boys'],
    message: 'Manjummel Boys is Malayalam dubbed — Original Telugu only!',
  },
  {
    terms: ['aavesham'],
    message: 'Aavesham is Malayalam dubbed — Original Telugu only!',
  },
  {
    terms: ['amaran'],
    message: 'Amaran is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['maharaja'],
    message: 'Maharaja is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['ghajini'],
    message: 'Ghajini is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['7th sense', '7th sense', '7aum arivu', '7g brindavan colony'],
    message: 'That is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['kaithi', 'khaidi 2019'],
    message: 'Kaithi is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['bichagadu', 'pichaikkaran'],
    message: 'Bichagadu is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['singam', 'yamudu'],
    message: 'Singam / Yamudu is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['snehithudu', 'nanban'],
    message: 'Snehithudu is Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['roja', 'bombay', 'dalapathi', 'nayakudu'],
    message: 'Mani Ratnam classic, but Tamil dubbed — Original Telugu only!',
  },
  {
    terms: ['coolie', 'coolie 2025'],
    message: 'Coolie (Rajinikanth) is Tamil dubbed — Original Telugu only!',
  },
];

export const DAY_1_EDITION: DailyEdition = hydrateEditionWithCatalog({
  editionNumber: 1,
  editionCode: '#001',
  dateLabel: 'Edition #001 · Opening Reel',
  rounds: [
    // =========================================================================
    // ROUND 1 — VENKATESH
    // =========================================================================
    {
      id: 'd1-r1-venkatesh',
      roundNumber: 1,
      category: 'Lead Filmography',
      shortLabel: 'Venkatesh Movie',
      prompt: 'Name a Telugu movie starring Venkatesh.',
      placeholder: 'Type a Telugu movie title…',
      mostObviousPick: 'F2: Fun and Frustration',
      maxTier: 'banisa',
      catalogQuery: { actor: 'Venkatesh' },
      genericMissHint: 'Not recognized as a Venkatesh starrer — check spelling or try another Venky film!',
      traps: [
        {
          terms: ['rrr', 'baahubali', 'pushpa', 'pokiri', 'athadu', 'magadheera', 'salaar', 'devara', 'kalki'],
          message: 'Huge Telugu hit, but Victory Venkatesh isn’t in that one!',
        },
        {
          terms: ['venky'],
          message: 'Plot twist: "Venky" (2004) stars Ravi Teja, not Venkatesh!',
        },
        {
          terms: ['kisi ka bhai kisi ki jaan', 'anari', 'taqdeerwala'],
          message: 'That’s a Hindi Venkatesh film — Original Telugu only!',
        },
      ],
      answers: [
        // Routine (50–250)
        { id: 'v-f2', canonical: 'F2: Fun and Frustration', year: 2019, aliases: ['f2', 'fun and frustration', 'f2 fun and frustration'], baselinePopularity: 0.96, pickCount: 420 },
        { id: 'v-sv', canonical: 'Sankranthiki Vasthunam', year: 2025, aliases: ['sankranthiki vasthunnam', 'sankrantiki vastunam', 'sv 2025'], baselinePopularity: 0.95, pickCount: 395 },
        { id: 'v-nnn', canonical: 'Nuvvu Naaku Nachav', year: 2001, aliases: ['nnn', 'nuvvu naku nachav', 'nuvu naku nachav', 'nuvvu naaku nachaav'], baselinePopularity: 0.94, pickCount: 380 },
        { id: 'v-svsc', canonical: 'Seethamma Vakitlo Sirimalle Chettu', year: 2013, aliases: ['svsc', 'seetamma vakitlo sirimalle chettu', 'seethamma vakitlo'], baselinePopularity: 0.93, pickCount: 360 },
        { id: 'v-drushyam', canonical: 'Drushyam', year: 2014, aliases: ['drishyam'], baselinePopularity: 0.89, pickCount: 315 },

        // Cinephile (251–550)
        { id: 'v-malliswari', canonical: 'Malliswari', year: 2004, aliases: ['malleswari'], baselinePopularity: 0.74, pickCount: 260 },
        { id: 'v-chanti', canonical: 'Chanti', year: 1992, aliases: ['chanti 1992'], baselinePopularity: 0.71, pickCount: 240 },
        { id: 'v-amav', canonical: 'Aadavari Matalaku Arthale Verule', year: 2007, aliases: ['amav', 'adavari matalaku arthale verule', 'aadavari matalaku ardhale verule'], baselinePopularity: 0.72, pickCount: 248 },
        { id: 'v-bobbili-raja', canonical: 'Bobbili Raja', year: 1990, aliases: ['bobbiliraja'], baselinePopularity: 0.66, pickCount: 208 },
        { id: 'v-raja', canonical: 'Raja', year: 1999, aliases: ['raja 1999'], baselinePopularity: 0.67, pickCount: 215 },
        { id: 'v-kalisundam', canonical: 'Kalisundam Raa', year: 2000, aliases: ['kalisundam ra', 'kalisundamraa'], baselinePopularity: 0.66, pickCount: 205 },
        { id: 'v-chintakayala', canonical: 'Chintakayala Ravi', year: 2008, aliases: ['chintakayalaravi'], baselinePopularity: 0.62, pickCount: 184 },
        { id: 'v-guru', canonical: 'Guru', year: 2017, aliases: ['guru 2017'], baselinePopularity: 0.63, pickCount: 190 },
        { id: 'v-narappa', canonical: 'Narappa', year: 2021, aliases: [], baselinePopularity: 0.65, pickCount: 200 },
        { id: 'v-venky-mama', canonical: 'Venky Mama', year: 2019, aliases: ['venkymama'], baselinePopularity: 0.72, pickCount: 245 },
        { id: 'v-gharshana', canonical: 'Gharshana', year: 2004, aliases: ['garshana'], baselinePopularity: 0.69, pickCount: 228 },
        { id: 'v-tulasi', canonical: 'Tulasi', year: 2007, aliases: ['thulasi'], baselinePopularity: 0.62, pickCount: 184 },
        { id: 'v-lakshmi', canonical: 'Lakshmi', year: 2006, aliases: ['laxmi'], baselinePopularity: 0.64, pickCount: 196 },
        { id: 'v-sankranthi', canonical: 'Sankranthi', year: 2005, aliases: ['sankranti'], baselinePopularity: 0.61, pickCount: 178 },
        { id: 'v-preminchukundam', canonical: 'Preminchukundam Raa', year: 1997, aliases: ['preminchukundam ra'], baselinePopularity: 0.61, pickCount: 178 },
        { id: 'v-suryavamsam', canonical: 'Suryavamsam', year: 1998, aliases: ['surya vamsam', 'suryavamsham'], baselinePopularity: 0.65, pickCount: 200 },
        { id: 'v-f3', canonical: 'F3: Fun and Frustration', year: 2022, aliases: ['f3'], baselinePopularity: 0.75, pickCount: 265 },
        { id: 'v-drushyam2', canonical: 'Drushyam 2', year: 2021, aliases: ['drishyam 2'], baselinePopularity: 0.70, pickCount: 235 },
        { id: 'v-gopala', canonical: 'Gopala Gopala', year: 2015, aliases: ['gopalagopala'], baselinePopularity: 0.68, pickCount: 220 },
        { id: 'v-babu-bangaram', canonical: 'Babu Bangaram', year: 2016, aliases: ['babubangaram'], baselinePopularity: 0.60, pickCount: 172 },
        { id: 'v-namo-venkatesa', canonical: 'Namo Venkatesa', year: 2010, aliases: ['namo venkatesha', 'namovenkatesa'], baselinePopularity: 0.63, pickCount: 190 },
        { id: 'v-vasantham', canonical: 'Vasantham', year: 2003, aliases: ['vasantam'], baselinePopularity: 0.59, pickCount: 166 },
        { id: 'v-intlo-illalu', canonical: 'Intlo Illalu Vantintlo Priyuralu', year: 1996, aliases: ['intlo illalu'], baselinePopularity: 0.58, pickCount: 160 },
        { id: 'v-coolie-no1', canonical: 'Coolie No. 1', year: 1991, aliases: ['coolie no 1', 'coolie number 1'], baselinePopularity: 0.60, pickCount: 172 },
        { id: 'v-pavitra-bandham', canonical: 'Pavitra Bandham', year: 1996, aliases: ['pavithra bandham'], baselinePopularity: 0.58, pickCount: 160 },
        { id: 'v-premante-idera', canonical: 'Premante Idera', year: 1998, aliases: ['premante ideraa'], baselinePopularity: 0.57, pickCount: 155 },

        // Cult Fan (551–850)
        { id: 'v-shadow', canonical: 'Shadow', year: 2013, aliases: [], baselinePopularity: 0.34, pickCount: 55 },
        { id: 'v-subash-chandra-bose', canonical: 'Subash Chandra Bose', year: 2005, aliases: ['subhash chandra bose'], baselinePopularity: 0.28, pickCount: 38 },
        { id: 'v-swarna-kamalam', canonical: 'Swarna Kamalam', year: 1988, aliases: ['swarnakamalam'], baselinePopularity: 0.38, pickCount: 68 },
        { id: 'v-kshana-kshanam', canonical: 'Kshana Kshanam', year: 1991, aliases: ['kshanakshanam'], baselinePopularity: 0.42, pickCount: 84 },
        { id: 'v-ganesh', canonical: 'Ganesh', year: 1998, aliases: ['ganesh 1998'], baselinePopularity: 0.43, pickCount: 88 },
        { id: 'v-dharma-chakram', canonical: 'Dharma Chakram', year: 1996, aliases: ['dharmachakram'], baselinePopularity: 0.36, pickCount: 62 },
        { id: 'v-abbayigaru', canonical: 'Abbayigaru', year: 1993, aliases: ['abbayi garu'], baselinePopularity: 0.35, pickCount: 58 },
        { id: 'v-sundarakanda', canonical: 'Sundarakanda', year: 1992, aliases: ['sundara kanda'], baselinePopularity: 0.34, pickCount: 55 },
        { id: 'v-vasu', canonical: 'Vasu', year: 2002, aliases: ['vaasu'], baselinePopularity: 0.41, pickCount: 80 },
        { id: 'v-seenu', canonical: 'Seenu', year: 1999, aliases: [], baselinePopularity: 0.32, pickCount: 48 },
        { id: 'v-shatruvu', canonical: 'Shatruvu', year: 1991, aliases: ['satruvu', 'sathruvu'], baselinePopularity: 0.30, pickCount: 43 },
        { id: 'v-kaliyuga-pandavulu', canonical: 'Kaliyuga Pandavulu', year: 1986, aliases: ['kaliyugapandavulu'], baselinePopularity: 0.39, pickCount: 72 },
        { id: 'v-jayam-manadera', canonical: 'Jayam Manadera', year: 2000, aliases: ['jayam manade ra', 'jayam manaderaa'], baselinePopularity: 0.42, pickCount: 84 },
        { id: 'v-devi-putrudu', canonical: 'Devi Putrudu', year: 2001, aliases: ['deviputrudu'], baselinePopularity: 0.40, pickCount: 76 },
        { id: 'v-sahasa-veerudu', canonical: 'Sahasa Veerudu Sagara Kanya', year: 1996, aliases: ['sahasaveerudu sagarakanya'], baselinePopularity: 0.29, pickCount: 40 },
        { id: 'v-saindhav', canonical: 'Saindhav', year: 2024, aliases: [], baselinePopularity: 0.44, pickCount: 92 },
        { id: 'v-eenadu', canonical: 'Eenadu', year: 2009, aliases: [], baselinePopularity: 0.31, pickCount: 46 },
        { id: 'v-prema', canonical: 'Prema', year: 1989, aliases: [], baselinePopularity: 0.35, pickCount: 58 },
        { id: 'v-bodyguard', canonical: 'Bodyguard', year: 2012, aliases: [], baselinePopularity: 0.41, pickCount: 80 },
        { id: 'v-masala', canonical: 'Masala', year: 2013, aliases: [], baselinePopularity: 0.33, pickCount: 52 },
        { id: 'v-nagavalli', canonical: 'Nagavalli', year: 2010, aliases: [], baselinePopularity: 0.36, pickCount: 62 },
        { id: 'v-ori-devuda', canonical: 'Ori Devuda', year: 2022, aliases: ['oridevuda'], baselinePopularity: 0.35, pickCount: 58 },

        // Banisa (851–1000)
        { id: 'v-ajeyudu', canonical: 'Ajeyudu', year: 1987, aliases: [], baselinePopularity: 0.06, pickCount: 2 },
        { id: 'v-brahma-puthrudu', canonical: 'Brahma Puthrudu', year: 1988, aliases: ['brahmaputrudu', 'brahma putrudu'], baselinePopularity: 0.11, pickCount: 6 },
        { id: 'v-trimurtulu', canonical: 'Trimurtulu', year: 1987, aliases: ['trimurthulu', 'thrimurthulu'], baselinePopularity: 0.09, pickCount: 4 },
        { id: 'v-dhruva-nakshatram', canonical: 'Dhruva Nakshatram', year: 1989, aliases: ['dhruvanakshatram'], baselinePopularity: 0.07, pickCount: 2 },
        { id: 'v-varasudochadu', canonical: 'Varasudochadu', year: 1988, aliases: ['varasudochhadu'], baselinePopularity: 0.10, pickCount: 5 },
        { id: 'v-raktha-tilakam', canonical: 'Raktha Tilakam', year: 1988, aliases: ['raktatilakam', 'rakta tilakam'], baselinePopularity: 0.08, pickCount: 3 },
        { id: 'v-srinivasa-kalyanam', canonical: 'Srinivasa Kalyanam', year: 1987, aliases: [], baselinePopularity: 0.09, pickCount: 4 },
        { id: 'v-vijetha-vikram', canonical: 'Vijetha Vikram', year: 1987, aliases: ['vijeta vikram'], baselinePopularity: 0.05, pickCount: 1 },
        { id: 'v-gemini', canonical: 'Gemini', year: 2002, aliases: [], baselinePopularity: 0.14, pickCount: 9 },
        { id: 'v-kondapalli-raja', canonical: 'Kondapalli Raja', year: 1993, aliases: ['kondapalliraja'], baselinePopularity: 0.08, pickCount: 3 },
        { id: 'v-muddula-priyudu', canonical: 'Muddula Priyudu', year: 1994, aliases: ['muddulapriyudu'], baselinePopularity: 0.11, pickCount: 6 },
        { id: 'v-pokiri-raja', canonical: 'Pokiri Raja', year: 1995, aliases: ['pokiriraja'], baselinePopularity: 0.12, pickCount: 7 },
      ],
    },

    // =========================================================================
    // ROUND 2 — M. M. KEERAVANI
    // =========================================================================
    {
      id: 'd1-r2-keeravani',
      roundNumber: 2,
      category: 'Music Director',
      shortLabel: 'M. M. Keeravani',
      prompt: 'Name a Telugu movie with music by M. M. Keeravani.',
      placeholder: 'Type a Telugu movie title…',
      mostObviousPick: 'RRR',
      maxTier: 'banisa',
      catalogQuery: { composer: 'M. M. Keeravani' },
      genericMissHint: 'Not a Keeravani soundtrack — think Rajamouli, Raghavendra Rao, or 90s classics!',
      traps: [
        {
          terms: ['pushpa', 'pushpa 1', 'pushpa 2', 'rangasthalam', 'arya', 'bommarillu', 'gabbar singh', 'srimanthudu'],
          message: 'That’s Devi Sri Prasad (DSP) — M. M. Keeravani only!',
        },
        {
          terms: ['ala vaikunthapurramuloo', 'avpl', 'akhanda', 'guntur kaaram', 'bheemla nayak', 'dookudu', 'race gurram'],
          message: 'That’s Thaman S — M. M. Keeravani only!',
        },
        {
          terms: ['athadu', 'pokiri', 'khaleja', 'okkadu', 'indra', 'murari', 'kushi', 'tagore'],
          message: 'That’s Mani Sharma — M. M. Keeravani only!',
        },
        {
          terms: ['arjun reddy', 'kalki', 'kalki 2898 ad', 'devara', 'salaar', 'hanuman', 'sita ramam'],
          message: 'Different composer! Think M. M. Keeravani’s filmography.',
        },
        {
          terms: ['jism', 'sur', 'zakhm', 'paheli', 'special 26'],
          message: 'Composed by M. M. Kreem in Hindi — Original Telugu film only!',
        },
      ],
      answers: [
        // Routine (50–250)
        { id: 'k-rrr', canonical: 'RRR', year: 2022, aliases: ['roudram ranam rudhiram', 'r r r'], baselinePopularity: 0.98, pickCount: 460 },
        { id: 'k-bb1', canonical: 'Baahubali: The Beginning', year: 2015, aliases: ['baahubali', 'bahubali', 'baahubali 1', 'bahubali 1', 'bb1', 'bb'], baselinePopularity: 0.96, pickCount: 410 },
        { id: 'k-bb2', canonical: 'Baahubali 2: The Conclusion', year: 2017, aliases: ['baahubali 2', 'bahubali 2', 'bb2', 'baahubali the conclusion'], baselinePopularity: 0.94, pickCount: 385 },
        { id: 'k-magadheera', canonical: 'Magadheera', year: 2009, aliases: ['magadhira'], baselinePopularity: 0.91, pickCount: 340 },
        { id: 'k-eega', canonical: 'Eega', year: 2012, aliases: ['iga'], baselinePopularity: 0.87, pickCount: 280 },

        // Cinephile (251–550)
        { id: 'k-yamadonga', canonical: 'Yamadonga', year: 2007, aliases: ['yama donga'], baselinePopularity: 0.72, pickCount: 245 },
        { id: 'k-simhadri', canonical: 'Simhadri', year: 2003, aliases: [], baselinePopularity: 0.74, pickCount: 260 },
        { id: 'k-chatrapathi', canonical: 'Chatrapathi', year: 2005, aliases: ['chatrapati', 'chhatrapati'], baselinePopularity: 0.75, pickCount: 268 },
        { id: 'k-vikramarkudu', canonical: 'Vikramarkudu', year: 2006, aliases: [], baselinePopularity: 0.71, pickCount: 238 },
        { id: 'k-student-no1', canonical: 'Student No. 1', year: 2001, aliases: ['student no 1', 'student number 1', 'sn1'], baselinePopularity: 0.67, pickCount: 215 },
        { id: 'k-sye', canonical: 'Sye', year: 2004, aliases: ['sai'], baselinePopularity: 0.69, pickCount: 225 },
        { id: 'k-maryada-ramanna', canonical: 'Maryada Ramanna', year: 2010, aliases: ['maryadaramanna'], baselinePopularity: 0.68, pickCount: 220 },
        { id: 'k-annamayya', canonical: 'Annamayya', year: 1997, aliases: ['annamaya'], baselinePopularity: 0.73, pickCount: 252 },
        { id: 'k-sri-ramadasu', canonical: 'Sri Ramadasu', year: 2006, aliases: ['sriramadasu'], baselinePopularity: 0.66, pickCount: 208 },
        { id: 'k-gharana-mogudu', canonical: 'Gharana Mogudu', year: 1992, aliases: ['gharanamogudu'], baselinePopularity: 0.65, pickCount: 200 },
        { id: 'k-pelli-sandadi', canonical: 'Pelli Sandadi', year: 1996, aliases: ['pellisandadi'], baselinePopularity: 0.68, pickCount: 220 },
        { id: 'k-vedam', canonical: 'Vedam', year: 2010, aliases: [], baselinePopularity: 0.62, pickCount: 184 },
        { id: 'k-bimbisara', canonical: 'Bimbisara', year: 2022, aliases: [], baselinePopularity: 0.61, pickCount: 178 },
        { id: 'k-gangotri', canonical: 'Gangotri', year: 2003, aliases: ['gangothri'], baselinePopularity: 0.60, pickCount: 172 },
        { id: 'k-badrinath', canonical: 'Badrinath', year: 2011, aliases: ['badrinadh'], baselinePopularity: 0.59, pickCount: 166 },
        { id: 'k-dammu', canonical: 'Dammu', year: 2012, aliases: ['dhammu'], baselinePopularity: 0.58, pickCount: 160 },
        { id: 'k-shirdi-sai', canonical: 'Shirdi Sai', year: 2012, aliases: ['shirdisai'], baselinePopularity: 0.57, pickCount: 155 },
        { id: 'k-hhvm', canonical: 'Hari Hara Veera Mallu', year: 2025, aliases: ['hhvm', 'harihara veeramallu'], baselinePopularity: 0.64, pickCount: 196 },

        // Cult Fan (551–850)
        { id: 'k-kshana-kshanam', canonical: 'Kshana Kshanam', year: 1991, aliases: ['kshanakshanam'], baselinePopularity: 0.42, pickCount: 84 },
        { id: 'k-criminal', canonical: 'Criminal', year: 1994, aliases: [], baselinePopularity: 0.36, pickCount: 62 },
        { id: 'k-anukokunda', canonical: 'Anukokunda Oka Roju', year: 2005, aliases: ['anukokunda oka roju', 'aor'], baselinePopularity: 0.41, pickCount: 80 },
        { id: 'k-okariki-okaru', canonical: 'Okariki Okaru', year: 2003, aliases: ['okarikiokaru'], baselinePopularity: 0.39, pickCount: 72 },
        { id: 'k-rajanna', canonical: 'Rajanna', year: 2011, aliases: [], baselinePopularity: 0.35, pickCount: 58 },
        { id: 'k-allari-priyudu', canonical: 'Allari Priyudu', year: 1993, aliases: ['allaripriyudu'], baselinePopularity: 0.36, pickCount: 62 },
        { id: 'k-seetharamaiah', canonical: 'Seetharamaiah Gari Manavaralu', year: 1991, aliases: ['seetaramaiah gari manavaralu', 'sitharamaiah gari manavaralu'], baselinePopularity: 0.38, pickCount: 68 },
        { id: 'k-allari-alludu', canonical: 'Allari Alludu', year: 1993, aliases: ['allarialludu'], baselinePopularity: 0.34, pickCount: 55 },
        { id: 'k-president-gari-pellam', canonical: 'President Gari Pellam', year: 1992, aliases: [], baselinePopularity: 0.32, pickCount: 48 },
        { id: 'k-major-chandrakanth', canonical: 'Major Chandrakanth', year: 1993, aliases: ['major chandrakanth'], baselinePopularity: 0.35, pickCount: 58 },
        { id: 'k-matrudevobhava', canonical: 'Matrudevobhava', year: 1993, aliases: ['mathrudevobhava'], baselinePopularity: 0.38, pickCount: 68 },
        { id: 'k-subha-sankalpam', canonical: 'Subha Sankalpam', year: 1995, aliases: ['subhasankalpam', 'shubha sankalpam'], baselinePopularity: 0.33, pickCount: 52 },
        { id: 'k-bombay-priyudu', canonical: 'Bombay Priyudu', year: 1996, aliases: ['bombaypriyudu'], baselinePopularity: 0.30, pickCount: 43 },
        { id: 'k-allari-mogudu', canonical: 'Allari Mogudu', year: 1992, aliases: ['allarimogudu'], baselinePopularity: 0.31, pickCount: 46 },
        { id: 'k-sundarakanda', canonical: 'Sundarakanda', year: 1992, aliases: ['sundara kanda'], baselinePopularity: 0.32, pickCount: 48 },
        { id: 'k-om-namo', canonical: 'Om Namo Venkatesaya', year: 2017, aliases: ['om namo venkateshaya'], baselinePopularity: 0.34, pickCount: 55 },
        { id: 'k-savyasachi', canonical: 'Savyasachi', year: 2018, aliases: [], baselinePopularity: 0.36, pickCount: 62 },
        { id: 'k-konda-polam', canonical: 'Konda Polam', year: 2021, aliases: ['kondapolam'], baselinePopularity: 0.33, pickCount: 52 },
        { id: 'k-ntr-kathanayakudu', canonical: 'NTR: Kathanayakudu', year: 2019, aliases: ['ntr kathanayakudu', 'kathanayakudu'], baselinePopularity: 0.35, pickCount: 58 },
        { id: 'k-pandurangadu', canonical: 'Pandurangadu', year: 2008, aliases: [], baselinePopularity: 0.34, pickCount: 55 },
        { id: 'k-sahasa-veerudu', canonical: 'Sahasa Veerudu Sagara Kanya', year: 1996, aliases: [], baselinePopularity: 0.28, pickCount: 38 },
        { id: 'k-aapadbhandavudu', canonical: 'Aapadbhandavudu', year: 1992, aliases: ['apadbandhavudu', 'aapadbandhavudu'], baselinePopularity: 0.30, pickCount: 43 },
        { id: 'k-jhummandi', canonical: 'Jhummandi Naadam', year: 2010, aliases: ['jummandi nadam', 'jhummandi nadam'], baselinePopularity: 0.27, pickCount: 35 },

        // Banisa (851–1000)
        { id: 'k-okato-number', canonical: 'Okato Number Kurraadu', year: 2002, aliases: ['okato number kurradu', '1st number kurradu'], baselinePopularity: 0.08, pickCount: 3 },
        { id: 'k-manasu-mamata', canonical: 'Manasu Mamata', year: 1990, aliases: ['manasu mamatha', 'manasumamata'], baselinePopularity: 0.06, pickCount: 2 },
        { id: 'k-pallakilo', canonical: 'Pallakilo Pellikoothuru', year: 2004, aliases: ['pallakilo pellikuthuru'], baselinePopularity: 0.11, pickCount: 6 },
        { id: 'k-lahiri', canonical: 'Lahiri Lahiri Lahirilo', year: 2002, aliases: ['lahiri lahiri'], baselinePopularity: 0.14, pickCount: 9 },
        { id: 'k-sp-parasuram', canonical: 'S. P. Parasuram', year: 1994, aliases: ['sp parasuram', 's p parasuram'], baselinePopularity: 0.10, pickCount: 5 },
        { id: 'k-mechanic-alludu', canonical: 'Mechanic Alludu', year: 1993, aliases: [], baselinePopularity: 0.12, pickCount: 7 },
        { id: 'k-size-zero', canonical: 'Size Zero', year: 2015, aliases: ['sizezero'], baselinePopularity: 0.13, pickCount: 8 },
        { id: 'k-pelli-sandad', canonical: 'Pelli SandaD', year: 2021, aliases: ['pelli sandad 2021'], baselinePopularity: 0.12, pickCount: 7 },
        { id: 'k-yuvarathna', canonical: 'Yuvarathna', year: 2002, aliases: ['yuvaratna'], baselinePopularity: 0.07, pickCount: 2 },
        { id: 'k-intinta-annamayya', canonical: 'Intinta Annamayya', year: 2013, aliases: [], baselinePopularity: 0.05, pickCount: 1 },
      ],
    },

    // =========================================================================
    // ROUND 3 — ONE-WORD TELUGU TITLE STARTING WITH "S"
    // =========================================================================
    {
      id: 'd1-r3-oneword-s',
      roundNumber: 3,
      category: 'Title Constraint',
      shortLabel: 'One-Word "S" Title',
      prompt: 'Name a one-word Telugu movie title starting with "S".',
      placeholder: 'Type a one-word "S" title…',
      mostObviousPick: 'Salaar',
      maxTier: 'banisa',
      constraints: { startsWith: 's', maxWords: 1 },
      catalogQuery: { constraints: { startsWith: 's', maxWords: 1 } },
      genericMissHint: 'Not in our one-word "S" Telugu film archive — try another single-word title!',
      traps: [
        {
          terms: ['sarileru neekevvaru', 'sarileru nikevvaru'],
          message: 'Sarileru Neekevvaru is 2 words — one-word title only!',
        },
        {
          terms: ['sankranthiki vasthunam', 'sankranthiki vasthunnam'],
          message: 'Sankranthiki Vasthunam is 2 words — one-word title only!',
        },
        {
          terms: ['sita ramam', 'seetha ramam'],
          message: 'Sita Ramam is 2 words — one-word title only!',
        },
        {
          terms: ['student no 1', 'student no. 1', 'student number 1'],
          message: 'Student No. 1 is 3 words — one-word title only!',
        },
        {
          terms: ['seethamma vakitlo sirimalle chettu', 'svsc'],
          message: 'That’s 4 words (and acronyms don’t count here) — one-word title only!',
        },
        {
          terms: ['sri ramadasu', 'sarkaru vaari paata', 'shyam singha roy', 'soggade chinni nayana', 'swarna kamalam', 'saripodhaa sanivaaram'],
          message: 'Multi-word title! Needs to be strictly ONE word starting with "S".',
        },
      ],
      answers: [
        // Routine (50–250)
        { id: 's-salaar', canonical: 'Salaar', year: 2023, aliases: ['salar'], baselinePopularity: 0.97, pickCount: 440 },
        { id: 's-srimanthudu', canonical: 'Srimanthudu', year: 2015, aliases: ['sreemanthudu', 'srimantudu'], baselinePopularity: 0.94, pickCount: 390 },
        { id: 's-saaho', canonical: 'Saaho', year: 2019, aliases: ['saho'], baselinePopularity: 0.92, pickCount: 360 },
        { id: 's-sarrainodu', canonical: 'Sarrainodu', year: 2016, aliases: ['sarainodu'], baselinePopularity: 0.90, pickCount: 330 },
        { id: 's-simhadri', canonical: 'Simhadri', year: 2003, aliases: [], baselinePopularity: 0.89, pickCount: 315 },
        { id: 's-shiva', canonical: 'Shiva', year: 1989, aliases: ['siva'], baselinePopularity: 0.88, pickCount: 300 },

        // Cinephile (251–550)
        { id: 's-simha', canonical: 'Simha', year: 2010, aliases: [], baselinePopularity: 0.72, pickCount: 245 },
        { id: 's-stalin', canonical: 'Stalin', year: 2006, aliases: [], baselinePopularity: 0.70, pickCount: 230 },
        { id: 's-sye', canonical: 'Sye', year: 2004, aliases: [], baselinePopularity: 0.73, pickCount: 252 },
        { id: 's-supreme', canonical: 'Supreme', year: 2016, aliases: [], baselinePopularity: 0.64, pickCount: 196 },
        { id: 's-satyam', canonical: 'Satyam', year: 2003, aliases: ['sathyam'], baselinePopularity: 0.66, pickCount: 208 },
        { id: 's-samba', canonical: 'Samba', year: 2004, aliases: [], baselinePopularity: 0.63, pickCount: 190 },
        { id: 's-santosham', canonical: 'Santosham', year: 2002, aliases: ['santhosham'], baselinePopularity: 0.67, pickCount: 215 },
        { id: 's-super', canonical: 'Super', year: 2005, aliases: [], baselinePopularity: 0.64, pickCount: 196 },
        { id: 's-subham', canonical: 'Subham', year: 2025, aliases: ['shubham'], baselinePopularity: 0.62, pickCount: 184 },
        { id: 's-sainikudu', canonical: 'Sainikudu', year: 2006, aliases: [], baselinePopularity: 0.61, pickCount: 178 },
        { id: 's-sankranthi', canonical: 'Sankranthi', year: 2005, aliases: ['sankranti'], baselinePopularity: 0.60, pickCount: 172 },
        { id: 's-sammohanam', canonical: 'Sammohanam', year: 2018, aliases: [], baselinePopularity: 0.59, pickCount: 166 },
        { id: 's-saindhav', canonical: 'Saindhav', year: 2024, aliases: [], baselinePopularity: 0.61, pickCount: 178 },
        { id: 's-single', canonical: 'Single', year: 2025, aliases: [], baselinePopularity: 0.58, pickCount: 160 },

        // Cult Fan (551–850) — Classics + regularly trolled/meme cult icons (Shakthi, Shadow, Sontham, Skanda, Spyder, Sudigadu)
        { id: 's-shakthi', canonical: 'Shakthi', year: 2011, aliases: ['shakti', 'sakthi'], baselinePopularity: 0.38, pickCount: 68 },
        { id: 's-shadow', canonical: 'Shadow', year: 2013, aliases: [], baselinePopularity: 0.34, pickCount: 55 },
        { id: 's-sontham', canonical: 'Sontham', year: 2002, aliases: ['sontam'], baselinePopularity: 0.42, pickCount: 84 },
        { id: 's-skanda', canonical: 'Skanda', year: 2023, aliases: [], baselinePopularity: 0.40, pickCount: 76 },
        { id: 's-spyder', canonical: 'Spyder', year: 2017, aliases: ['spider'], baselinePopularity: 0.42, pickCount: 84 },
        { id: 's-sudigadu', canonical: 'Sudigadu', year: 2012, aliases: ['sudigaadu'], baselinePopularity: 0.44, pickCount: 92 },
        { id: 's-sankarabharanam', canonical: 'Sankarabharanam', year: 1980, aliases: ['shankarabharanam'], baselinePopularity: 0.40, pickCount: 76 },
        { id: 's-swathimuthyam', canonical: 'Swathimuthyam', year: 1986, aliases: ['swathi muthyam', 'swatimutyam'], baselinePopularity: 0.38, pickCount: 68 },
        { id: 's-sindhooram', canonical: 'Sindhooram', year: 1997, aliases: ['sindooram'], baselinePopularity: 0.35, pickCount: 58 },
        { id: 's-swayamvaram', canonical: 'Swayamvaram', year: 1999, aliases: [], baselinePopularity: 0.36, pickCount: 62 },
        { id: 's-subhalekha', canonical: 'Subhalekha', year: 1982, aliases: ['shubhalekha'], baselinePopularity: 0.34, pickCount: 55 },
        { id: 's-swayamkrushi', canonical: 'Swayamkrushi', year: 1987, aliases: [], baselinePopularity: 0.37, pickCount: 65 },
        { id: 's-sirivennela', canonical: 'Sirivennela', year: 1986, aliases: [], baselinePopularity: 0.33, pickCount: 52 },
        { id: 's-solo', canonical: 'Solo', year: 2011, aliases: [], baselinePopularity: 0.39, pickCount: 72 },
        { id: 's-shock', canonical: 'Shock', year: 2006, aliases: [], baselinePopularity: 0.36, pickCount: 62 },
        { id: 's-sreekaram', canonical: 'Sreekaram', year: 2021, aliases: ['srikaram'], baselinePopularity: 0.37, pickCount: 65 },
        { id: 's-spy', canonical: 'Spy', year: 2023, aliases: [], baselinePopularity: 0.39, pickCount: 72 },
        { id: 's-shatruvu', canonical: 'Shatruvu', year: 1991, aliases: ['sathruvu'], baselinePopularity: 0.32, pickCount: 48 },
        { id: 's-suryavamsam', canonical: 'Suryavamsam', year: 1998, aliases: ['suryavamsham'], baselinePopularity: 0.43, pickCount: 88 },
        { id: 's-seenu', canonical: 'Seenu', year: 1999, aliases: [], baselinePopularity: 0.31, pickCount: 46 },
        { id: 's-savyasachi', canonical: 'Savyasachi', year: 2018, aliases: [], baselinePopularity: 0.38, pickCount: 68 },
        { id: 's-sitara', canonical: 'Sitara', year: 1984, aliases: ['sithara'], baselinePopularity: 0.29, pickCount: 40 },
        { id: 's-sundarakanda', canonical: 'Sundarakanda', year: 1992, aliases: [], baselinePopularity: 0.34, pickCount: 55 },
        { id: 's-saahasam', canonical: 'Sahasam', year: 2013, aliases: ['saahasam'], baselinePopularity: 0.39, pickCount: 72 },
        { id: 's-sankham', canonical: 'Sankham', year: 2009, aliases: ['shankham'], baselinePopularity: 0.35, pickCount: 58 },
        { id: 's-samajavaragamana', canonical: 'Samajavaragamana', year: 2023, aliases: [], baselinePopularity: 0.44, pickCount: 92 },

        // Banisa (851–1000)
        { id: 's-samanyudu', canonical: 'Samanyudu', year: 2006, aliases: ['saamanyudu'], baselinePopularity: 0.09, pickCount: 4 },
        { id: 's-swamy', canonical: 'Swamy', year: 2004, aliases: ['swami'], baselinePopularity: 0.10, pickCount: 5 },
        { id: 's-snehituda', canonical: 'Snehituda', year: 2009, aliases: ['snehithuda'], baselinePopularity: 0.07, pickCount: 2 },
        { id: 's-soggadu', canonical: 'Soggadu', year: 1975, aliases: [], baselinePopularity: 0.11, pickCount: 6 },
        { id: 's-seethayya', canonical: 'Seethayya', year: 2003, aliases: ['seetayya'], baselinePopularity: 0.12, pickCount: 7 },
        { id: 's-seshu', canonical: 'Seshu', year: 2002, aliases: [], baselinePopularity: 0.09, pickCount: 4 },
        { id: 's-sarada', canonical: 'Sarada', year: 1973, aliases: ['sharada'], baselinePopularity: 0.06, pickCount: 2 },
        { id: 's-swathi', canonical: 'Swathi', year: 1984, aliases: ['swati'], baselinePopularity: 0.09, pickCount: 4 },
        { id: 's-subhodayam', canonical: 'Subhodayam', year: 1980, aliases: ['shubhodayam'], baselinePopularity: 0.10, pickCount: 5 },
        { id: 's-sankeerthana', canonical: 'Sankeerthana', year: 1987, aliases: ['sankirtana'], baselinePopularity: 0.07, pickCount: 2 },
        { id: 's-sriramulayya', canonical: 'Sriramulayya', year: 1999, aliases: ['sri ramulayya'], baselinePopularity: 0.08, pickCount: 3 },
        { id: 's-swagatam', canonical: 'Swagatam', year: 2008, aliases: ['swagatham'], baselinePopularity: 0.12, pickCount: 7 },
        { id: 's-shourya', canonical: 'Shourya', year: 2016, aliases: ['shaurya'], baselinePopularity: 0.09, pickCount: 4 },
        { id: 's-shamantakamani', canonical: 'Shamantakamani', year: 2017, aliases: ['shamanthakamani'], baselinePopularity: 0.13, pickCount: 8 },
        { id: 's-saakshyam', canonical: 'Saakshyam', year: 2018, aliases: ['sakshyam'], baselinePopularity: 0.11, pickCount: 6 },
        { id: 's-soukhyam', canonical: 'Soukhyam', year: 2015, aliases: [], baselinePopularity: 0.06, pickCount: 2 },
        { id: 's-speedunnodu', canonical: 'Speedunnodu', year: 2016, aliases: [], baselinePopularity: 0.10, pickCount: 5 },
        { id: 's-sivaiah', canonical: 'Sivaiah', year: 1998, aliases: ['shivaiah'], baselinePopularity: 0.07, pickCount: 2 },
      ],
    },

    // =========================================================================
    // ROUND 4 — GEETHA ARTS
    // =========================================================================
    {
      id: 'd1-r4-geetha-arts',
      roundNumber: 4,
      category: 'Production Banner',
      shortLabel: 'Geetha Arts Film',
      prompt: 'Name a Telugu movie produced by Geetha Arts.',
      placeholder: 'Type a Geetha Arts title…',
      mostObviousPick: 'Ala Vaikunthapurramuloo',
      maxTier: 'banisa',
      catalogQuery: { studio: 'Geetha Arts' },
      genericMissHint: 'Not a Geetha Arts / GA2 Pictures production — think Allu Aravind’s banner!',
      traps: [
        {
          terms: ['pushpa', 'pushpa 1', 'pushpa 2', 'rangasthalam', 'srimanthudu'],
          message: 'That’s Mythri Movie Makers — Geetha Arts / GA2 Pictures only!',
        },
        {
          terms: ['rrr', 'baahubali', 'baahubali 2', 'eega'],
          message: 'DVV / Arka Media! Magadheera was Geetha Arts, not that one.',
        },
        {
          terms: ['julayi', 'attarintiki daredi', 'race gurram', 'arya', 'arya 2', 'dj'],
          message: 'Close orbit, different banner — Geetha Arts / GA2 Pictures only!',
        },
        {
          terms: ['ghajini hindi', 'jersey hindi', 'shehzada'],
          message: 'Geetha Arts co-produced that in Hindi — Original Telugu film only!',
        },
      ],
      answers: [
        // Routine (50–250)
        { id: 'ga-avpl', canonical: 'Ala Vaikunthapurramuloo', year: 2020, aliases: ['avpl', 'ala vaikuntapuramlo', 'ala vaikunthapuramlo'], baselinePopularity: 0.97, pickCount: 450 },
        { id: 'ga-magadheera', canonical: 'Magadheera', year: 2009, aliases: ['magadhira'], baselinePopularity: 0.95, pickCount: 410 },
        { id: 'ga-geetha-govindam', canonical: 'Geetha Govindam', year: 2018, aliases: ['gita govindam', 'geetagovindam'], baselinePopularity: 0.92, pickCount: 355 },
        { id: 'ga-sarrainodu', canonical: 'Sarrainodu', year: 2016, aliases: ['sarainodu'], baselinePopularity: 0.90, pickCount: 330 },
        { id: 'ga-thandel', canonical: 'Thandel', year: 2025, aliases: ['tandel'], baselinePopularity: 0.88, pickCount: 295 },

        // Cinephile (251–550)
        { id: 'ga-jalsa', canonical: 'Jalsa', year: 2008, aliases: [], baselinePopularity: 0.74, pickCount: 195 },
        { id: 'ga-100-love', canonical: '100% Love', year: 2011, aliases: ['100 percent love', '100love', 'hundred percent love'], baselinePopularity: 0.70, pickCount: 162 },
        { id: 'ga-meb', canonical: 'Most Eligible Bachelor', year: 2021, aliases: ['meb'], baselinePopularity: 0.68, pickCount: 148 },
        { id: 'ga-bbm', canonical: 'Bhale Bhale Magadivoy', year: 2015, aliases: ['bbm', 'bhale bhale magadivoi'], baselinePopularity: 0.71, pickCount: 170 },
        { id: 'ga-dhruva', canonical: 'Dhruva', year: 2016, aliases: ['druva'], baselinePopularity: 0.73, pickCount: 185 },
        { id: 'ga-prp', canonical: 'Prati Roju Pandage', year: 2019, aliases: ['prathi roju pandage', 'prp'], baselinePopularity: 0.66, pickCount: 134 },
        { id: 'ga-taxiwaala', canonical: 'Taxiwaala', year: 2018, aliases: ['taxiwala', 'taxi wala'], baselinePopularity: 0.67, pickCount: 140 },
        { id: 'ga-bunny', canonical: 'Bunny', year: 2005, aliases: [], baselinePopularity: 0.68, pickCount: 150 },
        { id: 'ga-happy', canonical: 'Happy', year: 2006, aliases: [], baselinePopularity: 0.64, pickCount: 120 },
        { id: 'ga-parugu', canonical: 'Parugu', year: 2008, aliases: [], baselinePopularity: 0.62, pickCount: 108 },
        { id: 'ga-gangotri', canonical: 'Gangotri', year: 2003, aliases: ['gangothri'], baselinePopularity: 0.63, pickCount: 115 },
        { id: 'ga-badrinath', canonical: 'Badrinath', year: 2011, aliases: [], baselinePopularity: 0.65, pickCount: 128 },
        { id: 'ga-srirastu', canonical: 'Srirastu Subhamastu', year: 2016, aliases: ['sreerastu subhamastu'], baselinePopularity: 0.59, pickCount: 92 },
        { id: 'ga-pasivadi-pranam', canonical: 'Pasivadi Pranam', year: 1987, aliases: ['pasivadi praanam'], baselinePopularity: 0.61, pickCount: 102 },
        { id: 'ga-attaku-yamudu', canonical: 'Attaku Yamudu Ammayiki Mogudu', year: 1989, aliases: ['athaku yamudu ammayiki mogudu'], baselinePopularity: 0.60, pickCount: 96 },
        { id: 'ga-rowdy-alludu', canonical: 'Rowdy Alludu', year: 1991, aliases: ['rowdyalludu'], baselinePopularity: 0.58, pickCount: 88 },
        { id: 'ga-annayya', canonical: 'Annayya', year: 2000, aliases: ['annaya'], baselinePopularity: 0.59, pickCount: 90 },
        { id: 'ga-master', canonical: 'Master', year: 1997, aliases: ['master 1997'], baselinePopularity: 0.62, pickCount: 110 },
        { id: 'ga-aay', canonical: 'Aay', year: 2024, aliases: ['aay 2024'], baselinePopularity: 0.63, pickCount: 114 },
        { id: 'ga-single', canonical: 'Single', year: 2025, aliases: [], baselinePopularity: 0.60, pickCount: 98 },

        // Cult Fan (551–850)
        { id: 'ga-vijetha', canonical: 'Vijetha', year: 1985, aliases: ['vijeta'], baselinePopularity: 0.43, pickCount: 60 },
        { id: 'ga-pellam-oorelithe', canonical: 'Pellam Oorelithe', year: 2003, aliases: ['pellam urelithe', 'pellam oorelithey'], baselinePopularity: 0.41, pickCount: 54 },
        { id: 'ga-daddy', canonical: 'Daddy', year: 2001, aliases: [], baselinePopularity: 0.44, pickCount: 62 },
        { id: 'ga-johnny', canonical: 'Johnny', year: 2003, aliases: ['johny'], baselinePopularity: 0.45, pickCount: 66 },
        { id: 'ga-mechanic-alludu', canonical: 'Mechanic Alludu', year: 1993, aliases: [], baselinePopularity: 0.37, pickCount: 42 },
        { id: 'ga-sp-parasuram', canonical: 'S. P. Parasuram', year: 1994, aliases: ['sp parasuram'], baselinePopularity: 0.33, pickCount: 32 },
        { id: 'ga-kotha-janta', canonical: 'Kotha Janta', year: 2014, aliases: ['kothajanta'], baselinePopularity: 0.39, pickCount: 48 },
        { id: 'ga-18-pages', canonical: '18 Pages', year: 2022, aliases: ['eighteen pages'], baselinePopularity: 0.45, pickCount: 65 },
        { id: 'ga-urvasivo', canonical: 'Urvasivo Rakshasivo', year: 2022, aliases: ['urvashivo rakshasivo'], baselinePopularity: 0.40, pickCount: 52 },
        { id: 'ga-pakka-commercial', canonical: 'Pakka Commercial', year: 2022, aliases: [], baselinePopularity: 0.41, pickCount: 54 },
        { id: 'ga-vbvk', canonical: 'Vinaro Bhagyamu Vishnu Katha', year: 2023, aliases: ['vbvk', 'vinaro bhagyamu'], baselinePopularity: 0.38, pickCount: 45 },
        { id: 'ga-ckc', canonical: 'Chaavu Kaburu Challaga', year: 2021, aliases: ['chavu kaburu challaga', 'ckc'], baselinePopularity: 0.39, pickCount: 47 },
        { id: 'ga-andarivaadu', canonical: 'Andarivaadu', year: 2005, aliases: ['andarivadu'], baselinePopularity: 0.42, pickCount: 58 },
        { id: 'ga-kota-bommali', canonical: 'Kota Bommali PS', year: 2023, aliases: ['kotabommali ps', 'kota bommali'], baselinePopularity: 0.43, pickCount: 60 },

        // Banisa (851–1000)
        { id: 'ga-bantrothu', canonical: 'Bantrothu Bharya', year: 1974, aliases: ['bantrotu bharya'], baselinePopularity: 0.05, pickCount: 4 },
        { id: 'ga-aradhana', canonical: 'Aradhana', year: 1987, aliases: ['aaradhana'], baselinePopularity: 0.11, pickCount: 10 },
        { id: 'ga-hero', canonical: 'Hero', year: 1984, aliases: ['hero 1984'], baselinePopularity: 0.10, pickCount: 9 },
        { id: 'ga-chattaniki', canonical: 'Chattaniki Kallu Levu', year: 1981, aliases: ['chattaniki kallu levu'], baselinePopularity: 0.12, pickCount: 12 },
        { id: 'ga-yamakinkarudu', canonical: 'Yamakinkarudu', year: 1982, aliases: ['yama kinkarudu'], baselinePopularity: 0.09, pickCount: 8 },
        { id: 'ga-kotha-jeevithalu', canonical: 'Kotha Jeevithalu', year: 1981, aliases: ['kotha jivithalu'], baselinePopularity: 0.06, pickCount: 5 },
        { id: 'ga-pelli-chesi-choodu', canonical: 'Pelli Chesi Choodu', year: 1988, aliases: ['pelli chesi chudu'], baselinePopularity: 0.09, pickCount: 8 },
      ],
    },

    // =========================================================================
    // ROUND 5 — ICONIC BRAHMANANDAM CHARACTERS
    // =========================================================================
    {
      id: 'd1-r5-brahmanandam',
      roundNumber: 5,
      category: 'Comedy Pantheon',
      shortLabel: 'Brahmi Character',
      prompt: 'Name an iconic character played by Brahmanandam.',
      placeholder: 'Type a character name…',
      mostObviousPick: 'Kill Bill Pandey',
      maxTier: 'banisa',
      genericMissHint: 'Not in our Brahmi character hall of fame — remember, type the character name, not the movie!',
      traps: [
        {
          terms: ['race gurram', 'adhurs', 'venky', 'manmadhudu', 'ready', 'dookudu', 'baadshah', 'king', 'jalsa', 'money', 'aha naa pellanta', 'dhee', 'kick', 'sontham', 'loukyam'],
          message: 'That’s the movie — name the character he played!',
        },
        {
          terms: ['brahmanandam', 'brahmi'],
          message: 'He’s the legend himself — give us one of his character names!',
        },
        {
          terms: ['chary', 'srirangam seshadri chary'],
          message: 'Chary in Adhurs is Jr. NTR — name Brahmi’s character instead!',
        },
      ],
      answers: [
        // Routine (50–250)
        { id: 'b-kbp', canonical: 'Kill Bill Pandey', subtitle: 'Race Gurram (2014)', aliases: ['kbp', 'killbill pandey', 'pandey'], baselinePopularity: 0.97, pickCount: 455 },
        { id: 'b-bhattu', canonical: 'Bhattu', subtitle: 'Adhurs (2010)', aliases: ['battu', 'bhattu garu'], baselinePopularity: 0.95, pickCount: 410 },
        { id: 'b-gajala', canonical: 'Gajala', subtitle: 'Venky (2004)', aliases: ['gajala from washington dc', 'gajala washington dc', 'ceo gajala'], baselinePopularity: 0.94, pickCount: 390 },
        { id: 'b-lavangam', canonical: 'Lavangam', subtitle: 'Manmadhudu (2002)', aliases: ['suryam lavangam'], baselinePopularity: 0.91, pickCount: 345 },
        { id: 'b-mcdowell', canonical: 'McDowell Murthy', subtitle: 'Ready (2008)', aliases: ['mcdowell murty', 'mcdowells murthy', 'murthy'], baselinePopularity: 0.89, pickCount: 315 },

        // Cinephile (251–550)
        { id: 'b-padmasri', canonical: 'Padmasri', subtitle: 'Dookudu (2011)', aliases: ['padma sri', 'padmashri'], baselinePopularity: 0.74, pickCount: 195 },
        { id: 'b-padmanabha', canonical: 'Padmanabha Simha', subtitle: 'Baadshah (2013)', aliases: ['padmanabhasimha'], baselinePopularity: 0.72, pickCount: 180 },
        { id: 'b-jayasurya', canonical: 'Jayasurya', subtitle: 'King (2008)', aliases: ['jaya surya', 'music director jayasurya'], baselinePopularity: 0.75, pickCount: 205 },
        { id: 'b-baddam-bhaskar', canonical: 'Baddam Bhaskar', subtitle: 'Jalsa (2008)', aliases: ['pranav', 'baddam baskar'], baselinePopularity: 0.67, pickCount: 142 },
        { id: 'b-khan-dada', canonical: 'Khan Dada', subtitle: 'Money (1993)', aliases: ['khandada'], baselinePopularity: 0.69, pickCount: 158 },
        { id: 'b-ara-gundu', canonical: 'Ara Gundu', subtitle: 'Aha Naa Pellanta (1987)', aliases: ['aragundu'], baselinePopularity: 0.66, pickCount: 135 },
        { id: 'b-michael-jackson', canonical: 'Michael Jackson', subtitle: 'Anaganaga Oka Roju (1997)', aliases: ['mj'], baselinePopularity: 0.62, pickCount: 112 },
        { id: 'b-gachibowli', canonical: 'Gachibowli Diwakar', subtitle: 'Konchem Ishtam Konchem Kashtam (2009)', aliases: ['diwakar', 'gachibowli divakar'], baselinePopularity: 0.70, pickCount: 165 },
        { id: 'b-chari', canonical: 'Chari', subtitle: 'Dhee (2007)', aliases: ['sastry', 'shastri', 'srihari chari'], baselinePopularity: 0.68, pickCount: 150 },
        { id: 'b-halwa-raj', canonical: 'Halwa Raj', subtitle: 'Kick (2009)', aliases: ['halwaraj'], baselinePopularity: 0.66, pickCount: 138 },
        { id: 'b-duvva-abbulu', canonical: 'Duvva Abbulu', subtitle: 'Vikramarkudu (2006)', aliases: ['duvva', 'duvvaabbulu'], baselinePopularity: 0.64, pickCount: 122 },
        { id: 'b-jilebi', canonical: 'Jilebi', subtitle: 'Sontham / Naayak', aliases: ['jalebi'], baselinePopularity: 0.65, pickCount: 128 },
        { id: 'b-paris-prasad', canonical: 'Paris Prasad', subtitle: 'Namo Venkatesa (2010)', aliases: ['parisprasad'], baselinePopularity: 0.63, pickCount: 116 },
        { id: 'b-bobby', canonical: 'Bobby', subtitle: 'Krishna (2008)', aliases: [], baselinePopularity: 0.61, pickCount: 105 },
        { id: 'b-bhadram', canonical: 'Bhadram', subtitle: 'Attarintiki Daredi (2013)', aliases: ['badram'], baselinePopularity: 0.64, pickCount: 124 },
        { id: 'b-chitragupta', canonical: 'Chitragupta', subtitle: 'Yamaleela / Yamadonga', aliases: ['chitra gupta'], baselinePopularity: 0.62, pickCount: 110 },
        { id: 'b-rajan', canonical: 'Rajan', subtitle: 'Kalki 2898 AD (2024)', aliases: [], baselinePopularity: 0.60, pickCount: 98 },

        // Cult Fan (551–850)
        { id: 'b-miriyam', canonical: 'Miriyam', subtitle: 'Khaleja (2010)', aliases: ['miriam'], baselinePopularity: 0.44, pickCount: 64 },
        { id: 'b-balu', canonical: 'Balu', subtitle: 'Malliswari (2004)', aliases: [], baselinePopularity: 0.42, pickCount: 58 },
        { id: 'b-sippy', canonical: 'Sippy', subtitle: 'Loukyam (2014)', aliases: ['sipy'], baselinePopularity: 0.43, pickCount: 60 },
        { id: 'b-chakrapani', canonical: 'Chakrapani', subtitle: 'Ranga Marthanda (2023)', aliases: ['chakri'], baselinePopularity: 0.45, pickCount: 65 },
        { id: 'b-recovery-ranjith', canonical: 'Recovery Ranjith Kumar', subtitle: 'Gabbar Singh (2012)', aliases: ['ranjith kumar', 'recovery ranjith'], baselinePopularity: 0.46, pickCount: 68 },
        { id: 'b-delhi-suri', canonical: 'Delhi Suri', subtitle: 'Aagadu (2014)', aliases: ['delhi soori', 'delhisuri'], baselinePopularity: 0.42, pickCount: 56 },
        { id: 'b-suzuki', canonical: 'Suzuki Subramanyam', subtitle: 'Bruce Lee: The Fighter (2015)', aliases: ['suzuki'], baselinePopularity: 0.41, pickCount: 53 },
        { id: 'b-koda-rambabu', canonical: 'Koda Rambabu', subtitle: 'S/O Satyamurthy (2015)', aliases: ['kodarambabu'], baselinePopularity: 0.40, pickCount: 50 },
        { id: 'b-veera-pratap', canonical: 'Veera Pratap', subtitle: 'Mirchi (2013)', aliases: ['veerapratap'], baselinePopularity: 0.37, pickCount: 42 },
        { id: 'b-manikyam', canonical: 'Manikyam', subtitle: 'Legend (2014)', aliases: [], baselinePopularity: 0.36, pickCount: 38 },
        { id: 'b-kittu', canonical: 'Kittu', subtitle: 'Athadu (2005)', aliases: ['krishna murthy'], baselinePopularity: 0.40, pickCount: 51 },
        { id: 'b-jaffa', canonical: 'Jasmine Falguda (Jaffa)', subtitle: 'Jaffa (2013)', aliases: ['jaffa', 'jasmine falguda'], baselinePopularity: 0.38, pickCount: 44 },
        { id: 'b-bhoomi', canonical: 'Bhoomi', subtitle: 'Brindavanam (2010)', aliases: ['bomi', 'bommarillu father'], baselinePopularity: 0.39, pickCount: 48 },

        // Banisa (851–1000)
        { id: 'b-apparao', canonical: 'Apparao', subtitle: 'Apparao Driving School (2004)', aliases: ['appa rao'], baselinePopularity: 0.12, pickCount: 12 },
        { id: 'b-anandam', canonical: 'Anandam', subtitle: 'Jamba Lakidi Pamba (1993)', aliases: [], baselinePopularity: 0.13, pickCount: 14 },
        { id: 'b-sathi-babu', canonical: 'Sathi Babu', subtitle: 'Bava Nachadu (2001)', aliases: ['sathibabu'], baselinePopularity: 0.10, pickCount: 9 },
        { id: 'b-rama-chandra', canonical: 'Rama Chandra Murthy', subtitle: 'Babai Hotel (1992)', aliases: ['babai', 'ramachandra murthy'], baselinePopularity: 0.08, pickCount: 7 },
        { id: 'b-parabrahma', canonical: 'Parabrahma Swamy', subtitle: 'Gudumba Shankar (2004)', aliases: ['parabrahma'], baselinePopularity: 0.09, pickCount: 8 },
        { id: 'b-mitra', canonical: 'Mitra', subtitle: 'Hello Brother (1994)', aliases: ['mithra'], baselinePopularity: 0.11, pickCount: 10 },
        { id: 'b-gopi', canonical: 'Gopi', subtitle: 'Bavagaru Bagunnara (1998)', aliases: [], baselinePopularity: 0.07, pickCount: 6 },
        { id: 'b-pandit-ravi', canonical: 'Pandit Ravi Teja', subtitle: 'Kick 2 (2015)', aliases: ['pandit'], baselinePopularity: 0.12, pickCount: 11 },
      ],
    },

    // =========================================================================
    // ROUND 6 — 2025 TELUGU RELEASES
    // =========================================================================
    {
      id: 'd1-r6-2025',
      roundNumber: 6,
      category: 'Release Calendar',
      shortLabel: '2025 Telugu Film',
      prompt: 'Name a Telugu movie released in 2025.',
      placeholder: 'Type a 2025 Telugu release…',
      mostObviousPick: 'Sankranthiki Vasthunam',
      maxTier: 'banisa',
      catalogQuery: { year: 2025 },
      genericMissHint: 'Not on the 2025 Telugu theatrical/streaming release slate — try another 2025 film!',
      traps: [
        {
          terms: ['pushpa 2', 'pushpa 2 the rule', 'pushpa the rule'],
          message: 'Pushpa 2 released in Dec 2024 — 2025 Telugu films only!',
        },
        {
          terms: ['kalki', 'kalki 2898 ad', 'devara', 'devara part 1', 'guntur kaaram', 'hanuman', 'hanu man', 'tillu square', 'lucky baskhar', 'saripodhaa sanivaaram', 'ka', 'aay', 'mathu vadalara 2', 'committee kurrollu'],
          message: 'That’s a 2024 release — 2025 Telugu films only!',
        },
        {
          terms: ['salaar', 'rrr', 'hi nanna', 'dasara', 'baby', 'virupaksha'],
          message: 'That released before 2025 — strictly 2025 Telugu films!',
        },
        {
          terms: ['the raja saab', 'raja saab', 'peddi', 'fauzi', 'spirit', 'paradise'],
          message: 'That’s a 2026+ release — strictly 2025 Telugu films!',
        },
      ],
      answers: [
        // Routine (50–250)
        { id: 'y25-sv', canonical: 'Sankranthiki Vasthunam', year: 2025, aliases: ['sankranthiki vasthunnam', 'sankrantiki vastunam'], baselinePopularity: 0.97, pickCount: 445 },
        { id: 'y25-game-changer', canonical: 'Game Changer', year: 2025, aliases: ['gamechanger', 'gc'], baselinePopularity: 0.94, pickCount: 395 },
        { id: 'y25-og', canonical: 'They Call Him OG', year: 2025, aliases: ['og', 'they call him o g'], baselinePopularity: 0.95, pickCount: 410 },
        { id: 'y25-daaku', canonical: 'Daaku Maharaaj', year: 2025, aliases: ['daku maharaj', 'daaku maharaj'], baselinePopularity: 0.90, pickCount: 335 },
        { id: 'y25-thandel', canonical: 'Thandel', year: 2025, aliases: ['tandel'], baselinePopularity: 0.88, pickCount: 300 },

        // Cinephile (251–550)
        { id: 'y25-hit3', canonical: 'HIT: The Third Case', year: 2025, aliases: ['hit 3', 'hit3', 'hit the third case'], baselinePopularity: 0.76, pickCount: 210 },
        { id: 'y25-kuberaa', canonical: 'Kuberaa', year: 2025, aliases: ['kubera'], baselinePopularity: 0.74, pickCount: 192 },
        { id: 'y25-mad-square', canonical: 'Mad Square', year: 2025, aliases: ['mad 2', 'mad2', 'madsquare'], baselinePopularity: 0.72, pickCount: 178 },
        { id: 'y25-court', canonical: 'Court: State vs A Nobody', year: 2025, aliases: ['court', 'court state vs a nobody', 'state vs a nobody'], baselinePopularity: 0.70, pickCount: 164 },
        { id: 'y25-hhvm', canonical: 'Hari Hara Veera Mallu', year: 2025, aliases: ['hhvm'], baselinePopularity: 0.71, pickCount: 170 },
        { id: 'y25-kingdom', canonical: 'Kingdom', year: 2025, aliases: ['vd12'], baselinePopularity: 0.69, pickCount: 155 },
        { id: 'y25-mirai', canonical: 'Mirai', year: 2025, aliases: [], baselinePopularity: 0.68, pickCount: 148 },
        { id: 'y25-kannappa', canonical: 'Kannappa', year: 2025, aliases: ['kanappa'], baselinePopularity: 0.66, pickCount: 136 },
        { id: 'y25-akhanda2', canonical: 'Akhanda 2', year: 2025, aliases: ['akhanda 2 thaandavam', 'akhanda thaandavam'], baselinePopularity: 0.73, pickCount: 185 },
        { id: 'y25-robinhood', canonical: 'Robinhood', year: 2025, aliases: ['robin hood'], baselinePopularity: 0.61, pickCount: 104 },
        { id: 'y25-single', canonical: 'Single', year: 2025, aliases: [], baselinePopularity: 0.63, pickCount: 116 },
        { id: 'y25-mass-jathara', canonical: 'Mass Jathara', year: 2025, aliases: ['mass jatara'], baselinePopularity: 0.60, pickCount: 98 },
        { id: 'y25-mazaka', canonical: 'Mazaka', year: 2025, aliases: ['majaka'], baselinePopularity: 0.58, pickCount: 88 },
        { id: 'y25-little-hearts', canonical: 'Little Hearts', year: 2025, aliases: ['littlehearts'], baselinePopularity: 0.62, pickCount: 112 },
        { id: 'y25-jack', canonical: 'Jack', year: 2025, aliases: ['jack konchem krack'], baselinePopularity: 0.59, pickCount: 92 },

        // Cult Fan (551–850)
        { id: 'y25-subham', canonical: 'Subham', year: 2025, aliases: ['shubham'], baselinePopularity: 0.44, pickCount: 62 },
        { id: 'y25-laila', canonical: 'Laila', year: 2025, aliases: [], baselinePopularity: 0.42, pickCount: 56 },
        { id: 'y25-bhairavam', canonical: 'Bhairavam', year: 2025, aliases: [], baselinePopularity: 0.43, pickCount: 60 },
        { id: 'y25-arjun-vyjayanthi', canonical: 'Arjun S/O Vyjayanthi', year: 2025, aliases: ['arjun son of vyjayanthi', 'arjun so vyjayanthi'], baselinePopularity: 0.45, pickCount: 66 },
        { id: 'y25-odela2', canonical: 'Odela 2', year: 2025, aliases: ['odela2'], baselinePopularity: 0.41, pickCount: 54 },
        { id: 'y25-thammudu', canonical: 'Thammudu', year: 2025, aliases: ['thammudu 2025'], baselinePopularity: 0.43, pickCount: 59 },
        { id: 'y25-8-vasantalu', canonical: '8 Vasantalu', year: 2025, aliases: ['eight vasantalu', '8 vasanthalu'], baselinePopularity: 0.40, pickCount: 50 },
        { id: 'y25-ghaati', canonical: 'Ghaati', year: 2025, aliases: ['ghati'], baselinePopularity: 0.44, pickCount: 63 },
        { id: 'y25-telusu-kada', canonical: 'Telusu Kada', year: 2025, aliases: ['telusukada'], baselinePopularity: 0.42, pickCount: 57 },
        { id: 'y25-andhra-king', canonical: 'Andhra King Taluka', year: 2025, aliases: ['andhra king'], baselinePopularity: 0.41, pickCount: 52 },
        { id: 'y25-brahma-anandam', canonical: 'Brahma Anandam', year: 2025, aliases: ['brahmaanandam'], baselinePopularity: 0.38, pickCount: 45 },
        { id: 'y25-kishkindhapuri', canonical: 'Kishkindhapuri', year: 2025, aliases: ['kishkindapuri'], baselinePopularity: 0.39, pickCount: 47 },
        { id: 'y25-sundarakanda25', canonical: 'Sundarakanda', year: 2025, aliases: ['sundarakanda 2025'], baselinePopularity: 0.36, pickCount: 39 },
        { id: 'y25-sarangapani', canonical: 'Sarangapani Jathakam', year: 2025, aliases: ['sarangapani'], baselinePopularity: 0.42, pickCount: 55 },
        { id: 'y25-k-ramp', canonical: 'K-Ramp', year: 2025, aliases: ['kramp', 'k ramp'], baselinePopularity: 0.39, pickCount: 48 },

        // Banisa (851–1000)
        { id: 'y25-uppu', canonical: 'Uppu Kappurambu', year: 2025, aliases: ['uppukappurambu'], baselinePopularity: 0.11, pickCount: 11 },
        { id: 'y25-raju-weds-rambai', canonical: 'Raju Weds Rambai', year: 2025, aliases: ['raju weds rambayi'], baselinePopularity: 0.13, pickCount: 14 },
        { id: 'y25-28-degree', canonical: '28 Degree Celsius', year: 2025, aliases: ['28 degrees celsius', '28c'], baselinePopularity: 0.08, pickCount: 7 },
        { id: 'y25-chaurya-paatham', canonical: 'Chaurya Paatham', year: 2025, aliases: ['chaurya patam'], baselinePopularity: 0.07, pickCount: 6 },
        { id: 'y25-baapu', canonical: 'Baapu', year: 2025, aliases: ['bapu'], baselinePopularity: 0.10, pickCount: 9 },
        { id: 'y25-champion', canonical: 'Champion', year: 2025, aliases: [], baselinePopularity: 0.12, pickCount: 12 },
        { id: 'y25-mowgli', canonical: 'Mowgli', year: 2025, aliases: ['mowgli 2025'], baselinePopularity: 0.09, pickCount: 8 },
        { id: 'y25-shambhala', canonical: 'Shambhala', year: 2025, aliases: ['sambala'], baselinePopularity: 0.10, pickCount: 9 },
        { id: 'y25-dude', canonical: 'Dude', year: 2025, aliases: [], baselinePopularity: 0.14, pickCount: 15 },
      ],
    },

    // =========================================================================
    // ROUND 7 — TELUGU REMAKE OF A TAMIL OR MALAYALAM FILM
    // =========================================================================
    {
      id: 'd1-r7-remake',
      roundNumber: 7,
      category: 'Cross-Industry Remake',
      shortLabel: 'Tamil/Malayalam Remake',
      prompt: 'Name a Telugu movie that is a remake of a Tamil or Malayalam film.',
      placeholder: 'Type a Telugu remake title…',
      mostObviousPick: 'Drushyam',
      maxTier: 'banisa',
      catalogQuery: { remakeOfLangs: ['Tamil', 'Malayalam'] },
      genericMissHint: 'Not a verified Tamil/Malayalam remake — try another Telugu adaptation!',
      traps: [
        {
          terms: ['pokiri', 'athadu', 'magadheera', 'rrr', 'pushpa', 'arjun reddy', 'bommarillu', 'okkadu', 'nuvvostanante nenoddantana', 'aadavari matalaku arthale verule', 'amav'],
          message: 'Plot twist: that’s an ORIGINAL Telugu film (remade into other languages, not the other way around)!',
        },
        {
          terms: ['gabbar singh', 'shankar dada mbbs', 'shankar dada zindabad', 'vakeel saab', 'gopala gopala', 'maestro', 'teen maar', 'thammudu', 'tammudu', 'oh baby', 'evaru', 'oopiri'],
          message: 'Remake, yes — but of a Hindi / Korean / French / Spanish film! Tamil or Malayalam remake only.',
        },
        {
          terms: ['yogi', 'nagavalli', 'u turn'],
          message: 'That’s a Kannada remake — Tamil or Malayalam remake only!',
        },
      ],
      answers: [
        // Routine (50–250)
        { id: 'rm-drushyam', canonical: 'Drushyam', year: 2014, subtitle: 'Malayalam: Drishyam', aliases: ['drishyam'], baselinePopularity: 0.97, pickCount: 440 },
        { id: 'rm-bheemla', canonical: 'Bheemla Nayak', year: 2022, subtitle: 'Malayalam: Ayyappanum Koshiyum', aliases: ['bhimla nayak', 'bheemlanayak'], baselinePopularity: 0.94, pickCount: 390 },
        { id: 'rm-tagore', canonical: 'Tagore', year: 2003, subtitle: 'Tamil: Ramana', aliases: [], baselinePopularity: 0.91, pickCount: 345 },
        { id: 'rm-khaidi150', canonical: 'Khaidi No. 150', year: 2017, subtitle: 'Tamil: Kaththi', aliases: ['khaidi no 150', 'kaidi 150', 'khaidi 150'], baselinePopularity: 0.92, pickCount: 360 },
        { id: 'rm-kushi', canonical: 'Kushi', year: 2001, subtitle: 'Tamil: Kushi', aliases: ['khushi'], baselinePopularity: 0.89, pickCount: 315 },

        // Cinephile (251–550)
        { id: 'rm-premam', canonical: 'Premam', year: 2016, subtitle: 'Malayalam: Premam', aliases: [], baselinePopularity: 0.74, pickCount: 260 },
        { id: 'rm-godfather', canonical: 'Godfather', year: 2022, subtitle: 'Malayalam: Lucifer', aliases: ['god father'], baselinePopularity: 0.72, pickCount: 245 },
        { id: 'rm-bro', canonical: 'Bro', year: 2023, subtitle: 'Tamil: Vinodaya Sitham', aliases: ['bro 2023'], baselinePopularity: 0.70, pickCount: 230 },
        { id: 'rm-chanti', canonical: 'Chanti', year: 1992, subtitle: 'Tamil: Chinna Thambi', aliases: [], baselinePopularity: 0.68, pickCount: 218 },
        { id: 'rm-nuvve-kavali', canonical: 'Nuvve Kavali', year: 2000, subtitle: 'Malayalam: Niram', aliases: ['nuve kavali'], baselinePopularity: 0.69, pickCount: 224 },
        { id: 'rm-drushyam2', canonical: 'Drushyam 2', year: 2021, subtitle: 'Malayalam: Drishyam 2', aliases: ['drishyam 2'], baselinePopularity: 0.74, pickCount: 258 },
        { id: 'rm-narappa', canonical: 'Narappa', year: 2021, subtitle: 'Tamil: Asuran', aliases: [], baselinePopularity: 0.71, pickCount: 236 },
        { id: 'rm-dhruva', canonical: 'Dhruva', year: 2016, subtitle: 'Tamil: Thani Oruvan', aliases: ['druva'], baselinePopularity: 0.73, pickCount: 252 },
        { id: 'rm-katamarayudu', canonical: 'Katamarayudu', year: 2017, subtitle: 'Tamil: Veeram', aliases: ['katamaraydu'], baselinePopularity: 0.65, pickCount: 200 },
        { id: 'rm-guru', canonical: 'Guru', year: 2017, subtitle: 'Tamil: Irudhi Suttru', aliases: [], baselinePopularity: 0.63, pickCount: 188 },
        { id: 'rm-gharshana', canonical: 'Gharshana', year: 2004, subtitle: 'Tamil: Kaakha Kaakha', aliases: ['garshana'], baselinePopularity: 0.67, pickCount: 214 },
        { id: 'rm-jaanu', canonical: 'Jaanu', year: 2020, subtitle: 'Tamil: 96', aliases: ['janu'], baselinePopularity: 0.66, pickCount: 208 },
        { id: 'rm-rakshasudu', canonical: 'Rakshasudu', year: 2019, subtitle: 'Tamil: Ratsasan', aliases: ['rakshashudu'], baselinePopularity: 0.64, pickCount: 196 },
        { id: 'rm-gaddalakonda', canonical: 'Gaddalakonda Ganesh', year: 2019, subtitle: 'Tamil: Jigarthanda', aliases: ['valmiki'], baselinePopularity: 0.65, pickCount: 200 },
        { id: 'rm-ori-devuda', canonical: 'Ori Devuda', year: 2022, subtitle: 'Tamil: Oh My Kadavule', aliases: ['oridevuda'], baselinePopularity: 0.62, pickCount: 182 },
        { id: 'rm-suryavamsam', canonical: 'Suryavamsam', year: 1998, subtitle: 'Tamil: Suryavamsam', aliases: ['suryavamsham'], baselinePopularity: 0.61, pickCount: 176 },
        { id: 'rm-raja', canonical: 'Raja', year: 1999, subtitle: 'Tamil: Unnidathil Ennai Koduthen', aliases: [], baselinePopularity: 0.60, pickCount: 170 },
        { id: 'rm-pedarayudu', canonical: 'Pedarayudu', year: 1995, subtitle: 'Tamil: Nattamai', aliases: ['peddarayudu'], baselinePopularity: 0.64, pickCount: 196 },
        { id: 'rm-hitler', canonical: 'Hitler', year: 1997, subtitle: 'Malayalam: Hitler', aliases: [], baselinePopularity: 0.62, pickCount: 184 },
        { id: 'rm-bodyguard', canonical: 'Bodyguard', year: 2012, subtitle: 'Malayalam: Bodyguard', aliases: [], baselinePopularity: 0.59, pickCount: 165 },
        { id: 'rm-muddula-mavayya', canonical: 'Muddula Mavayya', year: 1989, subtitle: 'Tamil: En Thangachi Padichava', aliases: ['muddula mavaya'], baselinePopularity: 0.55, pickCount: 145 },

        // Cult Fan (551–850)
        { id: 'rm-bhola-shankar', canonical: 'Bhola Shankar', year: 2023, subtitle: 'Tamil: Vedalam', aliases: ['bholashankar'], baselinePopularity: 0.42, pickCount: 84 },
        { id: 'rm-hanuman-junction', canonical: 'Hanuman Junction', year: 2001, subtitle: 'Malayalam: Thenkasipattanam', aliases: ['hanumanjunction'], baselinePopularity: 0.44, pickCount: 92 },
        { id: 'rm-uma-maheswara', canonical: 'Uma Maheswara Ugra Roopasya', year: 2020, subtitle: 'Malayalam: Maheshinte Prathikaaram', aliases: ['umamaheswara ugra roopasya', 'uma maheshwara'], baselinePopularity: 0.43, pickCount: 88 },
        { id: 'rm-falaknuma-das', canonical: 'Falaknuma Das', year: 2019, subtitle: 'Malayalam: Angamaly Diaries', aliases: ['falaknumadas'], baselinePopularity: 0.41, pickCount: 80 },
        { id: 'rm-butta-bomma', canonical: 'Butta Bomma', year: 2023, subtitle: 'Malayalam: Kappela', aliases: ['buttabomma'], baselinePopularity: 0.39, pickCount: 72 },
        { id: 'rm-lakshmi-narasimha', canonical: 'Lakshmi Narasimha', year: 2004, subtitle: 'Tamil: Saamy', aliases: ['laxmi narasimha'], baselinePopularity: 0.40, pickCount: 76 },
        { id: 'rm-annavaram', canonical: 'Annavaram', year: 2006, subtitle: 'Tamil: Thirupaachi', aliases: [], baselinePopularity: 0.38, pickCount: 68 },
        { id: 'rm-tadakha', canonical: 'Tadakha', year: 2013, subtitle: 'Tamil: Vettai', aliases: ['thadakha'], baselinePopularity: 0.39, pickCount: 72 },
        { id: 'rm-red', canonical: 'Red', year: 2021, subtitle: 'Tamil: Thadam', aliases: ['red 2021'], baselinePopularity: 0.41, pickCount: 80 },
        { id: 'rm-naa-saami-ranga', canonical: 'Naa Saami Ranga', year: 2024, subtitle: 'Malayalam: Porinju Mariam Jose', aliases: ['naa sami ranga'], baselinePopularity: 0.42, pickCount: 84 },
        { id: 'rm-suswagatham', canonical: 'Suswagatham', year: 1998, subtitle: 'Tamil: Love Today', aliases: ['suswagatam'], baselinePopularity: 0.37, pickCount: 65 },
        { id: 'rm-gokulamlo-seeta', canonical: 'Gokulamlo Seeta', year: 1997, subtitle: 'Tamil: Gokulathil Seethai', aliases: ['gokulamlo seetha'], baselinePopularity: 0.35, pickCount: 58 },
        { id: 'rm-nuvvu-vastavani', canonical: 'Nuvvu Vastavani', year: 2000, subtitle: 'Tamil: Thulladha Manamum Thullum', aliases: ['nuvvu vasthavani'], baselinePopularity: 0.39, pickCount: 72 },
        { id: 'rm-pellam-oorelithe', canonical: 'Pellam Oorelithe', year: 2003, subtitle: 'Tamil: Charlie Chaplin', aliases: ['pellam urelithe'], baselinePopularity: 0.36, pickCount: 62 },
        { id: 'rm-pasivadi-pranam', canonical: 'Pasivadi Pranam', year: 1987, subtitle: 'Malayalam: Poovinu Puthiya Poonthennal', aliases: [], baselinePopularity: 0.35, pickCount: 58 },
        { id: 'rm-naa-autograph', canonical: 'Naa Autograph', year: 2004, subtitle: 'Tamil: Autograph', aliases: ['naa autograph sweet memories'], baselinePopularity: 0.40, pickCount: 76 },
        { id: 'rm-sneham-kosam', canonical: 'Sneham Kosam', year: 1999, subtitle: 'Tamil: Natpukkaga', aliases: ['snehamkosam'], baselinePopularity: 0.35, pickCount: 58 },
        { id: 'rm-sankranthi', canonical: 'Sankranthi', year: 2005, subtitle: 'Tamil: Aanandham', aliases: ['sankranti'], baselinePopularity: 0.37, pickCount: 65 },
        { id: 'rm-vasantham', canonical: 'Vasantham', year: 2003, subtitle: 'Tamil: Priyamaana Thozhi', aliases: ['vasantam'], baselinePopularity: 0.36, pickCount: 62 },

        // Banisa (851–1000)
        { id: 'rm-intlo-srimathi', canonical: 'Intlo Srimathi Veedhilo Kumari', year: 2004, subtitle: 'Tamil: Gopura Vasalile', aliases: ['intlo srimati veedhilo kumari'], baselinePopularity: 0.08, pickCount: 3 },
        { id: 'rm-kousalya', canonical: 'Kousalya Krishnamurthy', year: 2019, subtitle: 'Tamil: Kanaa', aliases: ['kausalya krishnamurthy'], baselinePopularity: 0.13, pickCount: 8 },
        { id: 'rm-dongodu', canonical: 'Dongodu', year: 2003, subtitle: 'Malayalam: Meesa Madhavan', aliases: [], baselinePopularity: 0.09, pickCount: 4 },
        { id: 'rm-sreeram', canonical: 'Sreeram', year: 2002, subtitle: 'Tamil: Dhill', aliases: ['sriram'], baselinePopularity: 0.11, pickCount: 6 },
        { id: 'rm-kalyana-ramudu', canonical: 'Kalyana Ramudu', year: 2003, subtitle: 'Malayalam: Kalyana Raman', aliases: ['kalyanaramudu'], baselinePopularity: 0.12, pickCount: 7 },
        { id: 'rm-donga-dongadi', canonical: 'Donga Dongadi', year: 2004, subtitle: 'Tamil: Thiruda Thirudi', aliases: [], baselinePopularity: 0.08, pickCount: 3 },
        { id: 'rm-chinna-rayudu', canonical: 'Chinna Rayudu', year: 1992, subtitle: 'Tamil: Chinna Gounder', aliases: ['chinnarayudu'], baselinePopularity: 0.09, pickCount: 4 },
        { id: 'rm-pelli-peetalu', canonical: 'Pelli Peetalu', year: 1998, subtitle: 'Malayalam: Ee Puzhayum Kadannu', aliases: ['pelli pitalu'], baselinePopularity: 0.11, pickCount: 6 },
        { id: 'rm-nee-premakai', canonical: 'Nee Premakai', year: 2002, subtitle: 'Tamil: Kannethirey Thondrinal', aliases: [], baselinePopularity: 0.07, pickCount: 2 },
        { id: 'rm-ninne-premistha', canonical: 'Ninne Premistha', year: 2000, subtitle: 'Tamil: Nee Varuvai Ena', aliases: ['ninne premista'], baselinePopularity: 0.12, pickCount: 7 },
        { id: 'rm-subhakankshalu', canonical: 'Subhakankshalu', year: 1997, subtitle: 'Tamil: Poove Unakkaga', aliases: ['shubhakankshalu'], baselinePopularity: 0.13, pickCount: 8 },
      ],
    },
  ],
});

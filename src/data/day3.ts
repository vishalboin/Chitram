import { DailyEdition } from '../types/game';
import { hydrateEditionWithCatalog } from '../engine/catalogEngine';

export const DAY_3_EDITION: DailyEdition = hydrateEditionWithCatalog({
  editionNumber: 3,
  editionCode: '#003',
  dateLabel: 'Edition #003 · Vault Cut',
  rounds: [
    // =========================================================================
    // ROUND 1 — NAGARJUNA AKKINENI
    // =========================================================================
    {
      id: 'd3-r1-nagarjuna',
      roundNumber: 1,
      category: 'Lead Filmography',
      shortLabel: 'Nagarjuna Movie',
      prompt: 'Name a Telugu movie starring Nagarjuna Akkineni.',
      placeholder: 'Type a Telugu movie title…',
      mostObviousPick: 'Manam',
      maxTier: 'banisa',
      catalogQuery: { actor: 'Nagarjuna' },
      genericMissHint: 'Not recognized as a Nagarjuna film — check spelling or try another title!',
      traps: [
        {
          terms: ['pokiri', 'magadheera', 'rrr', 'baahubali', 'indra', 'athadu', 'pushpa', 'arjun reddy'],
          message: 'Blockbuster Telugu film, but Nagarjuna isn’t the lead in that one!',
        },
        {
          terms: ['nag', 'yuva samrat', 'akkineni nagarjuna', 'nagarjuna'],
          message: 'Name the movie title, not Nagarjuna himself!',
        },
        {
          terms: ['ye maaya chesave', 'premam', 'love story', 'majili', 'thandel'],
          message: 'That stars Naga Chaitanya, not Nagarjuna!',
        },
      ],
      answers: [
        // Routine / High Traffic
        { id: 'nag-oopiri', canonical: 'Oopiri', year: 2016, baselinePopularity: 0.84, pickCount: 339 },
        { id: 'nag-manam', canonical: 'Manam', year: 2014, baselinePopularity: 0.82, pickCount: 323 },
        { id: 'nag-geethanjali', canonical: 'Geethanjali', year: 1989, aliases: ['geetanjali', 'githanjali'], baselinePopularity: 0.74, pickCount: 263 },
        { id: 'nag-devadas', canonical: 'Devadas', year: 2018, aliases: ['devadasu'], baselinePopularity: 0.73, pickCount: 256 },
        { id: 'nag-don', canonical: 'Don', year: 2007, baselinePopularity: 0.72, pickCount: 249 },
        { id: 'nag-criminal', canonical: 'Criminal', year: 1994, baselinePopularity: 0.71, pickCount: 242 },
        { id: 'nag-mass', canonical: 'Mass', year: 2004, aliases: ['dammunte pattukora'], baselinePopularity: 0.70, pickCount: 235 },
        { id: 'nag-kuberaa', canonical: 'Kuberaa', year: 2025, aliases: ['kubera'], baselinePopularity: 0.64, pickCount: 197 },

        // Cinephile
        { id: 'nag-hellobrother', canonical: 'Hello Brother', year: 1994, baselinePopularity: 0.60, pickCount: 173 },
        { id: 'nag-manmadhudu', canonical: 'Manmadhudu', year: 2002, aliases: ['manmadudu'], baselinePopularity: 0.60, pickCount: 173 },
        { id: 'nag-super', canonical: 'Super', year: 2005, baselinePopularity: 0.59, pickCount: 167 },
        { id: 'nag-omnamo', canonical: 'Om Namo Venkatesaya', year: 2017, baselinePopularity: 0.59, pickCount: 167 },
        { id: 'nag-manmadhudu2', canonical: 'Manmadhudu 2', year: 2019, baselinePopularity: 0.58, pickCount: 161 },
        { id: 'nag-king', canonical: 'King', year: 2008, baselinePopularity: 0.56, pickCount: 151 },
        { id: 'nag-ninnepelladata', canonical: 'Ninne Pelladata', year: 1996, aliases: ['ninne pelladatha'], baselinePopularity: 0.55, pickCount: 145 },
        { id: 'nag-theghost', canonical: 'The Ghost', year: 2022, aliases: ['ghost'], baselinePopularity: 0.53, pickCount: 135 },
        { id: 'nag-bangarraju', canonical: 'Bangarraju', year: 2022, baselinePopularity: 0.47, pickCount: 106 },
        { id: 'nag-annamayya', canonical: 'Annamayya', year: 1997, baselinePopularity: 0.46, pickCount: 102 },
        { id: 'nag-shiva', canonical: 'Shiva', year: 1989, aliases: ['siva'], baselinePopularity: 0.45, pickCount: 97 },
        { id: 'nag-santosham', canonical: 'Santosham', year: 2002, aliases: ['santhosham'], baselinePopularity: 0.45, pickCount: 97 },
        { id: 'nag-soggade', canonical: 'Soggade Chinni Nayana', year: 2016, aliases: ['scn'], baselinePopularity: 0.40, pickCount: 77 },

        // Cult Fan
        { id: 'nag-kedi', canonical: 'Kedi', year: 2010, baselinePopularity: 0.45, pickCount: 97 },
        { id: 'nag-govinda', canonical: 'Govinda Govinda', year: 1994, baselinePopularity: 0.43, pickCount: 89 },
        { id: 'nag-sisindri', canonical: 'Sisindri', year: 1995, baselinePopularity: 0.43, pickCount: 89 },
        { id: 'nag-antham', canonical: 'Antham', year: 1992, baselinePopularity: 0.42, pickCount: 85 },
        { id: 'nag-boss', canonical: 'Boss', year: 2006, aliases: ['boss i love you'], baselinePopularity: 0.40, pickCount: 77 },
        { id: 'nag-sivamani', canonical: 'Sivamani', year: 2003, aliases: ['shivamani'], baselinePopularity: 0.38, pickCount: 69 },
        { id: 'nag-rajanna', canonical: 'Rajanna', year: 2011, baselinePopularity: 0.38, pickCount: 69 },
        { id: 'nag-nenunnanu', canonical: 'Nenunnanu', year: 2004, baselinePopularity: 0.37, pickCount: 66 },
        { id: 'nag-damarukam', canonical: 'Damarukam', year: 2012, baselinePopularity: 0.37, pickCount: 66 },
        { id: 'nag-nuvvuvastavani', canonical: 'Nuvvu Vasthavani', year: 2000, aliases: ['nuvvu vastavani'], baselinePopularity: 0.36, pickCount: 62 },
        { id: 'nag-sriramadasu', canonical: 'Sri Ramadasu', year: 2006, baselinePopularity: 0.36, pickCount: 62 },
        { id: 'nag-ragada', canonical: 'Ragada', year: 2010, baselinePopularity: 0.35, pickCount: 58 },
        { id: 'nag-bhai', canonical: 'Bhai', year: 2013, baselinePopularity: 0.33, pickCount: 52 },
        { id: 'nag-naasaamiranga', canonical: 'Naa Saami Ranga', year: 2024, baselinePopularity: 0.33, pickCount: 52 },
        { id: 'nag-vikram', canonical: 'Vikram', year: 1986, baselinePopularity: 0.32, pickCount: 49 },
        { id: 'nag-wilddog', canonical: 'Wild Dog', year: 2021, baselinePopularity: 0.30, pickCount: 43 },
        { id: 'nag-officer', canonical: 'Officer', year: 2018, baselinePopularity: 0.25, pickCount: 30 },

        // Banisa Deep Cuts
        { id: 'nag-gaganam', canonical: 'Gaganam', year: 2011, baselinePopularity: 0.04, pickCount: 1 },
        { id: 'nag-vajram', canonical: 'Vajram', year: 1996, baselinePopularity: 0.17, pickCount: 14 },
        { id: 'nag-presidentugari', canonical: 'Presidentu Gaari Pellaam', year: 1992, aliases: ['president gari pellam'], baselinePopularity: 0.02, pickCount: 1 },
        { id: 'nag-iddaru', canonical: 'Iddaru Iddare', year: 1990, baselinePopularity: 0.12, pickCount: 7 },
        { id: 'nag-muraleekrushnudu', canonical: 'Muraleekrushnudu', year: 1988, aliases: ['murali krishnudu'], baselinePopularity: 0.02, pickCount: 1 },
        { id: 'nag-nirnayam', canonical: 'Nirnayam', year: 1991, baselinePopularity: 0.33, pickCount: 52 },
      ],
    },

    // =========================================================================
    // ROUND 2 — MANI SHARMA SOUNDTRACKS
    // =========================================================================
    {
      id: 'd3-r2-manisharma',
      roundNumber: 2,
      category: 'Musical Discography',
      shortLabel: 'Mani Sharma',
      prompt: 'Name a Telugu movie with music by Mani Sharma.',
      placeholder: 'Type a Telugu movie title…',
      mostObviousPick: 'Pokiri',
      maxTier: 'banisa',
      catalogQuery: { composer: 'Mani Sharma' },
      genericMissHint: 'Not a Mani Sharma Telugu soundtrack — try another Melody Brahma album!',
      traps: [
        {
          terms: ['pushpa', 'rangasthalam', 'arya', 'bommarillu', 'jalsa', 'attarintiki daredi', 'gabbar singh'],
          message: 'That soundtrack is Devi Sri Prasad, not Mani Sharma!',
        },
        {
          terms: ['ala vaikunthapurramuloo', 'avpl', 'dookudu', 'race gurram', 'akhanda', 'guntur kaaram'],
          message: 'That’s Thaman S, not Mani Sharma!',
        },
        {
          terms: ['rrr', 'baahubali', 'magadheera', 'eega', 'chatrapathi', 'vikramarkudu'],
          message: 'That soundtrack is M. M. Keeravani, not Mani Sharma!',
        },
      ],
      answers: [
        // Routine
        { id: 'ms-pokiri', canonical: 'Pokiri', year: 2006, baselinePopularity: 0.85, pickCount: 347 },
        { id: 'ms-okkadu', canonical: 'Okkadu', year: 2003, baselinePopularity: 0.83, pickCount: 331 },
        { id: 'ms-athadu', canonical: 'Athadu', year: 2005, baselinePopularity: 0.82, pickCount: 323 },
        { id: 'ms-indra', canonical: 'Indra', year: 2002, baselinePopularity: 0.81, pickCount: 315 },
        { id: 'ms-billa', canonical: 'Billa', year: 2009, baselinePopularity: 0.81, pickCount: 315 },
        { id: 'ms-temper', canonical: 'Temper', year: 2015, baselinePopularity: 0.81, pickCount: 315 },
        { id: 'ms-ismart', canonical: 'iSmart Shankar', year: 2019, baselinePopularity: 0.74, pickCount: 263 },

        // Cinephile
        { id: 'ms-kushi', canonical: 'Kushi', year: 2001, baselinePopularity: 0.72, pickCount: 249 },
        { id: 'ms-svsc', canonical: 'Seethamma Vakitlo Sirimalle Chettu', year: 2013, aliases: ['svsc'], baselinePopularity: 0.72, pickCount: 249 },
        { id: 'ms-stalin', canonical: 'Stalin', year: 2006, baselinePopularity: 0.70, pickCount: 235 },
        { id: 'ms-murari', canonical: 'Murari', year: 2001, baselinePopularity: 0.68, pickCount: 222 },
        { id: 'ms-acharya', canonical: 'Acharya', year: 2022, baselinePopularity: 0.68, pickCount: 222 },
        { id: 'ms-parugu', canonical: 'Parugu', year: 2008, baselinePopularity: 0.66, pickCount: 209 },
        { id: 'ms-khaleja', canonical: 'Khaleja', year: 2010, aliases: ['mahesh khaleja'], baselinePopularity: 0.66, pickCount: 209 },
        { id: 'ms-yashoda', canonical: 'Yashoda', year: 2022, baselinePopularity: 0.66, pickCount: 209 },
        { id: 'ms-chirutha', canonical: 'Chirutha', year: 2007, baselinePopularity: 0.64, pickCount: 197 },
        { id: 'ms-arjun', canonical: 'Arjun', year: 2004, baselinePopularity: 0.61, pickCount: 179 },
        { id: 'ms-gentleman', canonical: 'Gentleman', year: 2016, baselinePopularity: 0.61, pickCount: 179 },
        { id: 'ms-tagore', canonical: 'Tagore', year: 2003, baselinePopularity: 0.59, pickCount: 167 },
        { id: 'ms-athidhi', canonical: 'Athidhi', year: 2007, baselinePopularity: 0.58, pickCount: 161 },
        { id: 'ms-samarasimha', canonical: 'Samarasimha Reddy', year: 1999, baselinePopularity: 0.54, pickCount: 140 },
        { id: 'ms-narasimhanaidu', canonical: 'Narasimha Naidu', year: 2001, baselinePopularity: 0.52, pickCount: 130 },

        // Cult Fan
        { id: 'ms-teenmaar', canonical: 'Teen Maar', year: 2011, aliases: ['teenmaar'], baselinePopularity: 0.55, pickCount: 145 },
        { id: 'ms-choodalani', canonical: 'Choodalani Vundi', year: 1998, aliases: ['choodalani undi'], baselinePopularity: 0.53, pickCount: 135 },
        { id: 'ms-ekniranjan', canonical: 'Ek Niranjan', year: 2009, baselinePopularity: 0.53, pickCount: 135 },
        { id: 'ms-raghavendra', canonical: 'Raghavendra', year: 2003, baselinePopularity: 0.53, pickCount: 135 },
        { id: 'ms-seenu', canonical: 'Seenu', year: 1999, baselinePopularity: 0.45, pickCount: 97 },
        { id: 'ms-bobby', canonical: 'Bobby', year: 2002, baselinePopularity: 0.45, pickCount: 97 },
        { id: 'ms-samba', canonical: 'Samba', year: 2004, baselinePopularity: 0.45, pickCount: 97 },
        { id: 'ms-jaichiranjeeva', canonical: 'Jai Chiranjeeva', year: 2005, baselinePopularity: 0.45, pickCount: 97 },
        { id: 'ms-athanokkade', canonical: 'Athanokkade', year: 2005, baselinePopularity: 0.43, pickCount: 89 },
        { id: 'ms-kantri', canonical: 'Kantri', year: 2008, baselinePopularity: 0.43, pickCount: 89 },
        { id: 'ms-gudumba', canonical: 'Gudumba Shankar', year: 2004, baselinePopularity: 0.34, pickCount: 55 },
        { id: 'ms-chirunavvutho', canonical: 'Chirunavvutho', year: 2000, baselinePopularity: 0.30, pickCount: 43 },
        { id: 'ms-ranam', canonical: 'Ranam', year: 2006, baselinePopularity: 0.30, pickCount: 43 },
        { id: 'ms-solo', canonical: 'Solo', year: 2011, baselinePopularity: 0.30, pickCount: 43 },

        // Banisa Deep Cuts
        { id: 'ms-mrugaraju', canonical: 'Mrugaraju', year: 2001, baselinePopularity: 0.16, pickCount: 12 },
        { id: 'ms-subashchandrabose', canonical: 'Subash Chandra Bose', year: 2005, aliases: ['subhash chandra bose'], baselinePopularity: 0.26, pickCount: 32 },
        { id: 'ms-balu', canonical: 'Balu', year: 2005, aliases: ['balu abcdefg'], baselinePopularity: 0.41, pickCount: 81 },
        { id: 'ms-kothimooka', canonical: 'Kothimooka', year: 2010, aliases: ['kothimook'], baselinePopularity: 0.02, pickCount: 1 },
        { id: 'ms-ongolugittha', canonical: 'Ongolu Giththa', year: 2013, aliases: ['ongole githa', 'ongole gitta'], baselinePopularity: 0.02, pickCount: 1 },
        { id: 'ms-ontari', canonical: 'Ontari', year: 2008, baselinePopularity: 0.02, pickCount: 1 },
      ],
    },

    // =========================================================================
    // ROUND 3 — ONE-WORD "M" TITLE
    // =========================================================================
    {
      id: 'd3-r3-mword',
      roundNumber: 3,
      category: 'Title Constraint',
      shortLabel: 'One-Word "M"',
      prompt: 'Name a one-word Telugu movie title starting with "M".',
      placeholder: 'One word starting with M…',
      mostObviousPick: 'Magadheera',
      maxTier: 'banisa',
      constraints: { startsWith: 'm', maxWords: 1 },
      catalogQuery: { constraints: { startsWith: 'm', maxWords: 1 } },
      genericMissHint: 'Not a recognized one-word Telugu movie starting with "M" — try another!',
      traps: [
        {
          terms: ['manasantha nuvve', 'mathu vadalara', 'miss shetty mr polishetty', 'malli raava', 'manmadha banam'],
          message: 'Starts with M, but that title has more than one word!',
        },
        {
          terms: ['pokiri', 'srimanthudu', 'pushpa', 'rangasthalam', 'athadu', 'akhanda'],
          message: 'Title must start with "M" — keep guessing!',
        },
      ],
      answers: [
        // Routine
        { id: 'm1-magadheera', canonical: 'Magadheera', year: 2009, baselinePopularity: 0.90, pickCount: 389 },
        { id: 'm1-mahanati', canonical: 'Mahanati', year: 2018, baselinePopularity: 0.88, pickCount: 372 },
        { id: 'm1-maharshi', canonical: 'Maharshi', year: 2019, baselinePopularity: 0.87, pickCount: 363 },
        { id: 'm1-manam', canonical: 'Manam', year: 2014, baselinePopularity: 0.82, pickCount: 323 },
        { id: 'm1-majili', canonical: 'Majili', year: 2019, baselinePopularity: 0.82, pickCount: 323 },
        { id: 'm1-mayabazar', canonical: 'Mayabazar', year: 1957, aliases: ['maya bazar'], baselinePopularity: 0.81, pickCount: 315 },
        { id: 'm1-major', canonical: 'Major', year: 2022, baselinePopularity: 0.81, pickCount: 315 },
        { id: 'm1-mirchi', canonical: 'Mirchi', year: 2013, baselinePopularity: 0.80, pickCount: 307 },

        // Cinephile
        { id: 'm1-mass', canonical: 'Mass', year: 2004, baselinePopularity: 0.70, pickCount: 235 },
        { id: 'm1-mirai', canonical: 'Mirai', year: 2025, baselinePopularity: 0.69, pickCount: 229 },
        { id: 'm1-murari', canonical: 'Murari', year: 2001, baselinePopularity: 0.68, pickCount: 222 },
        { id: 'm1-munna', canonical: 'Munna', year: 2007, baselinePopularity: 0.68, pickCount: 222 },
        { id: 'm1-manmadhudu', canonical: 'Manmadhudu', year: 2002, baselinePopularity: 0.60, pickCount: 173 },
        { id: 'm1-malliswari', canonical: 'Malliswari', year: 2004, baselinePopularity: 0.55, pickCount: 145 },
        { id: 'm1-mirapakay', canonical: 'Mirapakay', year: 2011, aliases: ['mirapakai'], baselinePopularity: 0.48, pickCount: 111 },
        { id: 'm1-maska', canonical: 'Maska', year: 2009, baselinePopularity: 0.45, pickCount: 97 },

        // Cult Fan
        { id: 'm1-mahatma', canonical: 'Mahatma', year: 2009, baselinePopularity: 0.36, pickCount: 62 },
        { id: 'm1-mugguru', canonical: 'Mugguru', year: 2011, baselinePopularity: 0.25, pickCount: 30 },
        { id: 'm1-mallesham', canonical: 'Mallesham', year: 2019, baselinePopularity: 0.26, pickCount: 32 },
        { id: 'm1-manu', canonical: 'Manu', year: 2018, baselinePopularity: 0.20, pickCount: 20 },
        { id: 'm1-masooda', canonical: 'Masooda', year: 2022, baselinePopularity: 0.36, pickCount: 62 },
        { id: 'm1-mukunda', canonical: 'Mukunda', year: 2014, baselinePopularity: 0.42, pickCount: 85 },
        { id: 'm1-malli', canonical: 'Malli', year: 1998, baselinePopularity: 0.22, pickCount: 23 },
        { id: 'm1-matrudevobhava', canonical: 'Matrudevobhava', year: 1993, aliases: ['mathrudevobhava'], baselinePopularity: 0.34, pickCount: 55 },

        // Banisa Deep Cuts
        { id: 'm1-mithrudu', canonical: 'Mithrudu', year: 2009, baselinePopularity: 0.09, pickCount: 4 },
        { id: 'm1-minugurulu', canonical: 'Minugurulu', year: 2014, baselinePopularity: 0.02, pickCount: 1 },
        { id: 'm1-mayagadu', canonical: 'Mayagadu', year: 2011, baselinePopularity: 0.14, pickCount: 9 },
        { id: 'm1-manodu', canonical: 'Manodu', year: 2006, baselinePopularity: 0.14, pickCount: 9 },
        { id: 'm1-mangala', canonical: 'Mangala', year: 1951, baselinePopularity: 0.14, pickCount: 9 },
        { id: 'm1-mythri', canonical: 'Mythri', year: 2012, baselinePopularity: 0.13, pickCount: 8 },
        { id: 'm1-madha', canonical: 'Madha', year: 2019, baselinePopularity: 0.13, pickCount: 8 },
        { id: 'm1-mahiravana', canonical: 'Mahiravana', year: 1940, baselinePopularity: 0.08, pickCount: 3 },
      ],
    },

    // =========================================================================
    // ROUND 4 — SURESH PRODUCTIONS
    // =========================================================================
    {
      id: 'd3-r4-sureshproductions',
      roundNumber: 4,
      category: 'Studio Vault',
      shortLabel: 'Suresh Productions',
      prompt: 'Name a Telugu movie produced by Suresh Productions.',
      placeholder: 'Type a Suresh Productions movie…',
      mostObviousPick: 'Eega',
      maxTier: 'banisa',
      catalogQuery: { studio: 'Suresh Productions' },
      genericMissHint: 'Not in the Suresh Productions vault — remember D. Ramanaidu & Suresh Babu banners!',
      traps: [
        {
          terms: ['baahubali', 'rrr', 'magadheera', 'pushpa', 'ala vaikunthapurramuloo'],
          message: 'Massive blockbuster, but not produced by Suresh Productions!',
        },
        {
          terms: ['ramanaidu', 'd ramanaidu', 'suresh babu', 'rana daggubati', 'venkatesh'],
          message: 'Name the movie title, not the Suresh Productions family!',
        },
        {
          terms: ['bommarillu', 'arya', 'srimanthudu', 'f2', 'sankranthiki vasthunam'],
          message: 'Popular Telugu hit, but another banner produced that one!',
        },
      ],
      answers: [
        // Routine
        { id: 'sp-eega', canonical: 'Eega', year: 2012, baselinePopularity: 0.89, pickCount: 380 },
        { id: 'sp-ene', canonical: 'Ee Nagaraniki Emaindi', year: 2018, aliases: ['ene', 'ee nagaraniki emaindi'], baselinePopularity: 0.80, pickCount: 307 },
        { id: 'sp-ohbaby', canonical: 'Oh! Baby', year: 2019, aliases: ['oh baby'], baselinePopularity: 0.80, pickCount: 307 },
        { id: 'sp-nnn', canonical: 'Nuvvu Naaku Nachav', year: 2001, aliases: ['nnn', 'nuvvu naaku nachchaav'], baselinePopularity: 0.72, pickCount: 249 },
        { id: 'sp-drushyam', canonical: 'Drushyam', year: 2014, aliases: ['drishyam'], baselinePopularity: 0.66, pickCount: 209 },

        // Cinephile
        { id: 'sp-drushyam2', canonical: 'Drushyam 2', year: 2021, baselinePopularity: 0.64, pickCount: 197 },
        { id: 'sp-nrnm', canonical: 'Nene Raju Nene Mantri', year: 2017, aliases: ['nrnm'], baselinePopularity: 0.57, pickCount: 156 },
        { id: 'sp-kancharapalem', canonical: 'C/o Kancharapalem', year: 2018, aliases: ['care of kancharapalem', 'co kancharapalem'], baselinePopularity: 0.57, pickCount: 156 },
        { id: 'sp-venkymama', canonical: 'Venky Mama', year: 2019, baselinePopularity: 0.57, pickCount: 156 },
        { id: 'sp-gopalagopala', canonical: 'Gopala Gopala', year: 2015, baselinePopularity: 0.56, pickCount: 151 },
        { id: 'sp-malliswari', canonical: 'Malliswari', year: 2004, baselinePopularity: 0.55, pickCount: 145 },
        { id: 'sp-tulasi', canonical: 'Tulasi', year: 2007, baselinePopularity: 0.51, pickCount: 125 },
        { id: 'sp-bobbiliraja', canonical: 'Bobbili Raja', year: 1990, baselinePopularity: 0.44, pickCount: 93 },
        { id: 'sp-kalisundam', canonical: 'Kalisundam Raa', year: 2000, baselinePopularity: 0.40, pickCount: 77 },
        { id: 'sp-coolieno1', canonical: 'Coolie No.1', year: 1991, aliases: ['coolie no 1'], baselinePopularity: 0.39, pickCount: 73 },

        // Cult Fan
        { id: 'sp-masala', canonical: 'Masala', year: 2013, baselinePopularity: 0.45, pickCount: 97 },
        { id: 'sp-avunu', canonical: 'Avunu', year: 2012, baselinePopularity: 0.43, pickCount: 89 },
        { id: 'sp-nuvvuleka', canonical: 'Nuvvu Leka Nenu Lenu', year: 2002, baselinePopularity: 0.42, pickCount: 85 },
        { id: 'sp-virataparvam', canonical: 'Virata Parvam', year: 2022, baselinePopularity: 0.42, pickCount: 85 },
        { id: 'sp-prema', canonical: 'Prema', year: 1989, baselinePopularity: 0.38, pickCount: 69 },
        { id: 'sp-soggadu', canonical: 'Soggadu', year: 2005, baselinePopularity: 0.38, pickCount: 69 },
        { id: 'sp-indruduchandrudu', canonical: 'Indrudu Chandrudu', year: 1989, baselinePopularity: 0.37, pickCount: 66 },
        { id: 'sp-preminchukundam', canonical: 'Preminchukundam Raa', year: 1997, baselinePopularity: 0.36, pickCount: 62 },
        { id: 'sp-namovenkatesa', canonical: 'Namo Venkatesa', year: 2010, baselinePopularity: 0.33, pickCount: 52 },
        { id: 'sp-narappa', canonical: 'Narappa', year: 2021, baselinePopularity: 0.30, pickCount: 43 },
        { id: 'sp-neekunenu', canonical: 'Neeku Nenu Naaku Nuvvu', year: 2003, baselinePopularity: 0.29, pickCount: 40 },
        { id: 'sp-dharmachakram', canonical: 'Dharma Chakram', year: 1996, baselinePopularity: 0.27, pickCount: 35 },
        { id: 'sp-jayammanadera', canonical: 'Jayam Manadera', year: 2000, baselinePopularity: 0.26, pickCount: 32 },
        { id: 'sp-ganesh', canonical: 'Ganesh', year: 1998, baselinePopularity: 0.25, pickCount: 30 },
        { id: 'sp-kaliyugapandavulu', canonical: 'Kaliyuga Pandavulu', year: 1986, baselinePopularity: 0.24, pickCount: 28 },
        { id: 'sp-ramudubheemudu', canonical: 'Ramudu Bheemudu', year: 1964, baselinePopularity: 0.18, pickCount: 16 },
        { id: 'sp-benduapparao', canonical: 'Bendu Apparao R.M.P', year: 2009, aliases: ['bendu apparao', 'bendu apparao rmp'], baselinePopularity: 0.18, pickCount: 16 },

        // Banisa Deep Cuts
        { id: 'sp-superpolice', canonical: 'Super Police', year: 1994, baselinePopularity: 0.18, pickCount: 16 },
        { id: 'sp-harivillu', canonical: 'Harivillu', year: 2003, baselinePopularity: 0.09, pickCount: 4 },
        { id: 'sp-amrutharamam', canonical: 'Amrutharamam', year: 2020, baselinePopularity: 0.08, pickCount: 3 },
        { id: 'sp-muchataga', canonical: 'Muchataga Mugguru', year: 1985, baselinePopularity: 0.10, pickCount: 5 },
        { id: 'sp-streejanma', canonical: 'Stree Janma', year: 1967, baselinePopularity: 0.10, pickCount: 5 },
        { id: 'sp-premanagar', canonical: 'Prema Nagar', year: 1971, aliases: ['prem nagar'], baselinePopularity: 0.22, pickCount: 23 },
      ],
    },

    // =========================================================================
    // ROUND 5 — ICONIC TELUGU HEROINE CHARACTERS
    // =========================================================================
    {
      id: 'd3-r5-heroines',
      roundNumber: 5,
      category: 'Iconic Characters',
      shortLabel: 'TFI Heroine Role',
      prompt: 'Name an iconic Telugu cinema heroine character (e.g., Hasini, Jessie, Devasena).',
      placeholder: 'Type a heroine character name…',
      mostObviousPick: 'Hasini',
      maxTier: 'banisa',
      genericMissHint: 'Not a recognized Telugu heroine character — type the character name (not actress or film)!',
      traps: [
        {
          terms: [
            'samantha', 'anushka', 'anushka shetty', 'genelia', 'sai pallavi',
            'trisha', 'kajal', 'kajal aggarwal', 'rashmika', 'rashmika mandanna',
            'keerthy suresh', 'ramya krishnan', 'soundarya', 'sridevi', 'savitri',
            'mrunal thakur', 'pooja hegde', 'nithya menen', 'raashii khanna',
          ],
          message: 'Name the character they played in a Telugu film, not the actress!',
        },
        {
          terms: [
            'bommarillu', 'ye maaya chesave', 'baahubali', 'arundhati', 'fidaa',
            'sita ramam', 'pushpa', 'rangasthalam', 'mahanati', 'khaleja', 'pokiri',
          ],
          message: 'That’s the movie title — name the heroine character inside it!',
        },
        {
          terms: ['neelambari', 'nilambari'],
          message: 'Neelambari is from Narasimha (Tamil Padayappa) — Original Telugu characters only!',
        },
      ],
      answers: [
        // Routine (50–250)
        { id: 'hc-hasini', canonical: 'Hasini', subtitle: 'Bommarillu (2006)', aliases: ['haasini', 'hasini rao'], baselinePopularity: 0.96, pickCount: 450 },
        { id: 'hc-devasena', canonical: 'Devasena', subtitle: 'Baahubali 1 & 2 (2015–17)', aliases: ['maharani devasena', 'yuvarani devasena'], baselinePopularity: 0.94, pickCount: 410 },
        { id: 'hc-sivagami', canonical: 'Sivagami', subtitle: 'Baahubali (2015–17)', aliases: ['sivagami devi', 'shivagami'], baselinePopularity: 0.92, pickCount: 375 },
        { id: 'hc-jessie', canonical: 'Jessie', subtitle: 'Ye Maaya Chesave (2010)', aliases: ['jessee', 'jessie thekekuttu'], baselinePopularity: 0.91, pickCount: 350 },
        { id: 'hc-srivalli', canonical: 'Srivalli', subtitle: 'Pushpa (2021–24)', aliases: ['shrivalli'], baselinePopularity: 0.89, pickCount: 325 },
        { id: 'hc-bhanumathi', canonical: 'Bhanumathi', subtitle: 'Fidaa (2017)', aliases: ['bhanumati', 'hybrid pilla'], baselinePopularity: 0.87, pickCount: 300 },
        { id: 'hc-sitamahalakshmi', canonical: 'Sita Mahalakshmi', subtitle: 'Sita Ramam (2022)', aliases: ['seetha mahalakshmi', 'noor jahan', 'princess noor jahan', 'sita', 'seetha'], baselinePopularity: 0.86, pickCount: 285 },
        { id: 'hc-arundhati', canonical: 'Arundhati', subtitle: 'Jejamma · Arundhati (2009)', aliases: ['jejamma', 'arundhathi'], baselinePopularity: 0.85, pickCount: 270 },

        // Cinephile (251–550)
        { id: 'hc-ramalakshmi', canonical: 'Rama Lakshmi', subtitle: 'Rangasthalam (2018)', aliases: ['ramalakshmi'], baselinePopularity: 0.72, pickCount: 235 },
        { id: 'hc-mithravinda', canonical: 'Mithravinda', subtitle: 'Magadheera (2009)', aliases: ['mithra', 'mithravinda devi', 'indu'], baselinePopularity: 0.70, pickCount: 220 },
        { id: 'hc-shruti', canonical: 'Shruti', subtitle: 'Pokiri (2006)', aliases: ['shruthi'], baselinePopularity: 0.67, pickCount: 198 },
        { id: 'hc-poori', canonical: 'Poori', subtitle: 'Athadu (2005)', aliases: ['puri'], baselinePopularity: 0.65, pickCount: 185 },
        { id: 'hc-subbu', canonical: 'Subbu', subtitle: 'Khaleja (2010)', aliases: ['subhashini', 'subbulu'], baselinePopularity: 0.64, pickCount: 178 },
        { id: 'hc-chitra', canonical: 'Chitra', subtitle: 'Pelli Choopulu (2016)', aliases: ['chithra'], baselinePopularity: 0.62, pickCount: 168 },
        { id: 'hc-geetha', canonical: 'Geetha', subtitle: 'Arya / Geetha Govindam', aliases: ['geeta'], baselinePopularity: 0.61, pickCount: 160 },
        { id: 'hc-bhagyalakshmi', canonical: 'Bhagyalakshmi', subtitle: 'Gabbar Singh (2012)', aliases: ['bhagyalaxmi'], baselinePopularity: 0.59, pickCount: 150 },
        { id: 'hc-bebamma', canonical: 'Bebamma', subtitle: 'Uppena (2021)', aliases: ['sangeetha', 'sangeeta'], baselinePopularity: 0.60, pickCount: 155 },
        { id: 'hc-sasirekha', canonical: 'Sasirekha', subtitle: 'Mayabazar (1957)', aliases: ['sashirekha', 'shashirekha'], baselinePopularity: 0.58, pickCount: 145 },
        { id: 'hc-roopa', canonical: 'Roopa', subtitle: 'Anand (2004)', aliases: ['rupa'], baselinePopularity: 0.57, pickCount: 140 },
        { id: 'hc-avantika', canonical: 'Avantika', subtitle: 'Baahubali (2015)', aliases: ['avanthika'], baselinePopularity: 0.56, pickCount: 135 },
        { id: 'hc-chitti', canonical: 'Chitti', subtitle: 'Jathi Ratnalu (2021)', aliases: ['chitty', 'chitti jathi ratnalu'], baselinePopularity: 0.55, pickCount: 130 },
        { id: 'hc-nandini', canonical: 'Nandini', subtitle: 'Nuvvu Naaku Nachav / Darling', baselinePopularity: 0.54, pickCount: 125 },

        // Cult Fan (551–850)
        { id: 'hc-madhumathi', canonical: 'Madhumathi', subtitle: 'Kushi (2001) / Happy (2006)', aliases: ['madhumati', 'madhu'], baselinePopularity: 0.44, pickCount: 82 },
        { id: 'hc-swapna', canonical: 'Swapna', subtitle: 'Okkadu (2003)', baselinePopularity: 0.43, pickCount: 78 },
        { id: 'hc-sailaja', canonical: 'Sailaja', subtitle: 'Varsham (2004) / Nenu Sailaja', aliases: ['shailaja'], baselinePopularity: 0.41, pickCount: 72 },
        { id: 'hc-siri', canonical: 'Siri', subtitle: 'Nuvvostanante Nenoddantana (2005)', baselinePopularity: 0.42, pickCount: 75 },
        { id: 'hc-vasundhara', canonical: 'Vasundhara', subtitle: 'Murari (2001) / Nuvvu Nenu (2001)', aliases: ['vasundara'], baselinePopularity: 0.39, pickCount: 65 },
        { id: 'hc-nithya', canonical: 'Nithya', subtitle: 'Ala Modalaindi (2011)', aliases: ['nitya'], baselinePopularity: 0.38, pickCount: 62 },
        { id: 'hc-jaanu', canonical: 'Jaanu', subtitle: 'Orange (2010) / Jaanu (2020)', aliases: ['janaki', 'janu'], baselinePopularity: 0.40, pickCount: 68 },
        { id: 'hc-sandhya', canonical: 'Sandhya', subtitle: 'Oy! (2009)', baselinePopularity: 0.37, pickCount: 58 },
        { id: 'hc-bindu', canonical: 'Bindu', subtitle: 'Eega (2012)', baselinePopularity: 0.38, pickCount: 60 },
        { id: 'hc-amulya', canonical: 'Amulya', subtitle: 'Ala Vaikunthapurramuloo (2020)', baselinePopularity: 0.36, pickCount: 54 },
        { id: 'hc-aravinda', canonical: 'Aravinda', subtitle: 'Aravinda Sametha (2018)', baselinePopularity: 0.35, pickCount: 50 },
        { id: 'hc-yashna', canonical: 'Yashna', subtitle: 'Hi Nanna (2023)', aliases: ['varsha'], baselinePopularity: 0.34, pickCount: 48 },
        { id: 'hc-pallavi', canonical: 'Pallavi', subtitle: 'Ninnu Kori (2017)', baselinePopularity: 0.33, pickCount: 44 },
        { id: 'hc-vennela', canonical: 'Vennela', subtitle: 'Mirchi / Badri / Dasara', baselinePopularity: 0.36, pickCount: 55 },
        { id: 'hc-bhramaramba', canonical: 'Bhramaramba', subtitle: 'Rarandoi Veduka Chudham (2017)', aliases: ['bramaramba'], baselinePopularity: 0.31, pickCount: 40 },
        { id: 'hc-sashi', canonical: 'Sashi', subtitle: 'Attarintiki Daredi (2013)', aliases: ['shashi'], baselinePopularity: 0.30, pickCount: 38 },
        { id: 'hc-indraja', canonical: 'Indraja', subtitle: 'Jagadeka Veerudu Athiloka Sundari (1990)', aliases: ['rani'], baselinePopularity: 0.29, pickCount: 35 },
        { id: 'hc-ammoru', canonical: 'Ammoru', subtitle: 'Ammoru (1995)', aliases: ['bhavani'], baselinePopularity: 0.32, pickCount: 42 },

        // Banisa (851–1,000)
        { id: 'hc-chanchala', canonical: 'Chanchala', subtitle: 'Bhaagamathie (2018)', aliases: ['bhaagamathie', 'chanchala ias'], baselinePopularity: 0.14, pickCount: 9 },
        { id: 'hc-saroja', canonical: 'Saroja', subtitle: 'Vedam (2010)', baselinePopularity: 0.13, pickCount: 8 },
        { id: 'hc-ramulamma', canonical: 'Ramulamma', subtitle: 'Osey Ramulamma (1997)', baselinePopularity: 0.11, pickCount: 6 },
        { id: 'hc-vyjayanthi', canonical: 'Vyjayanthi', subtitle: 'Kartavyam (1990)', aliases: ['vyjayanthi ips'], baselinePopularity: 0.10, pickCount: 5 },
        { id: 'hc-lalitha', canonical: 'Lalitha', subtitle: 'Swathi Muthyam (1986)', baselinePopularity: 0.08, pickCount: 3 },
        { id: 'hc-prabhavati', canonical: 'Prabhavati', subtitle: 'Oohalu Gusagusalade (2014)', aliases: ['prabhavathi'], baselinePopularity: 0.09, pickCount: 4 },
        { id: 'hc-leela', canonical: 'Leela Thomas', subtitle: 'Ante Sundaraniki! (2022)', aliases: ['leela'], baselinePopularity: 0.12, pickCount: 7 },
        { id: 'hc-missamma', canonical: 'Mary', subtitle: 'Missamma (1955)', aliases: ['missamma', 'mahalakshmi'], baselinePopularity: 0.07, pickCount: 2 },
      ],
    },

    // =========================================================================
    // ROUND 6 — 2018 TELUGU RELEASES
    // =========================================================================
    {
      id: 'd3-r6-2018',
      roundNumber: 6,
      category: 'Release Year',
      shortLabel: '2018 Release',
      prompt: 'Name a Telugu movie released in 2018.',
      placeholder: 'Type a 2018 Telugu movie…',
      mostObviousPick: 'Rangasthalam',
      maxTier: 'banisa',
      catalogQuery: { year: 2018 },
      genericMissHint: 'Not a recognized 2018 Telugu theatrical release — check the release year!',
      traps: [
        {
          terms: ['baahubali 2', 'arjun reddy', 'khaidi no 150', 'fidaa', 'jai lava kusa'],
          message: 'That released in 2017 — 2018 Telugu releases only!',
        },
        {
          terms: ['maharshi', 'ala vaikunthapurramuloo', 'rrr', 'pushpa', 'kalki 2898 ad', 'saaho'],
          message: 'Wrong release year — 2018 Telugu films only!',
        },
      ],
      answers: [
        // Routine
        { id: 'y18-geethagovindam', canonical: 'Geetha Govindam', year: 2018, aliases: ['geetha govindham'], baselinePopularity: 0.89, pickCount: 380 },
        { id: 'y18-mahanati', canonical: 'Mahanati', year: 2018, baselinePopularity: 0.88, pickCount: 372 },
        { id: 'y18-rangasthalam', canonical: 'Rangasthalam', year: 2018, baselinePopularity: 0.87, pickCount: 363 },
        { id: 'y18-asvr', canonical: 'Aravinda Sametha Veera Raghava', year: 2018, aliases: ['aravinda sametha', 'asvr'], baselinePopularity: 0.82, pickCount: 323 },
        { id: 'y18-tholiprema', canonical: 'Tholi Prema', year: 2018, baselinePopularity: 0.82, pickCount: 323 },
        { id: 'y18-bharat', canonical: 'Bharat Ane Nenu', year: 2018, aliases: ['ban'], baselinePopularity: 0.81, pickCount: 315 },
        { id: 'y18-naaperusurya', canonical: 'Naa Peru Surya', year: 2018, aliases: ['naa peru surya naa illu india'], baselinePopularity: 0.81, pickCount: 315 },
        { id: 'y18-ene', canonical: 'Ee Nagaraniki Emaindi', year: 2018, aliases: ['ene'], baselinePopularity: 0.80, pickCount: 307 },

        // Cinephile
        { id: 'y18-agnyaathavaasi', canonical: 'Agnyaathavaasi', year: 2018, aliases: ['agnyathavasi'], baselinePopularity: 0.75, pickCount: 270 },
        { id: 'y18-goodachari', canonical: 'Goodachari', year: 2018, baselinePopularity: 0.74, pickCount: 263 },
        { id: 'y18-devadas', canonical: 'Devadas', year: 2018, baselinePopularity: 0.73, pickCount: 256 },
        { id: 'y18-rx100', canonical: 'RX 100', year: 2018, aliases: ['rx100'], baselinePopularity: 0.68, pickCount: 222 },
        { id: 'y18-bhaagamathie', canonical: 'Bhaagamathie', year: 2018, aliases: ['bhagamathie'], baselinePopularity: 0.64, pickCount: 197 },
        { id: 'y18-taxiwala', canonical: 'Taxiwala', year: 2018, aliases: ['taxiwaala'], baselinePopularity: 0.62, pickCount: 185 },
        { id: 'y18-kancharapalem', canonical: 'C/o Kancharapalem', year: 2018, aliases: ['care of kancharapalem'], baselinePopularity: 0.57, pickCount: 156 },
        { id: 'y18-chalo', canonical: 'Chalo', year: 2018, baselinePopularity: 0.58, pickCount: 161 },
        { id: 'y18-sammohanam', canonical: 'Sammohanam', year: 2018, baselinePopularity: 0.54, pickCount: 140 },
        { id: 'y18-chilashow', canonical: 'Chi La Sow', year: 2018, aliases: ['chilasow'], baselinePopularity: 0.52, pickCount: 130 },

        // Cult Fan
        { id: 'y18-awe', canonical: 'Awe!', year: 2018, aliases: ['awe'], baselinePopularity: 0.44, pickCount: 93 },
        { id: 'y18-aaa', canonical: 'Amar Akbar Anthony', year: 2018, baselinePopularity: 0.41, pickCount: 81 },
        { id: 'y18-sailajareddy', canonical: 'Sailaja Reddy Alludu', year: 2018, baselinePopularity: 0.40, pickCount: 77 },
        { id: 'y18-padipadi', canonical: 'Padi Padi Leche Manasu', year: 2018, aliases: ['pplm'], baselinePopularity: 0.42, pickCount: 85 },
        { id: 'y18-anthariksham', canonical: 'Anthariksham 9000 KMPH', year: 2018, aliases: ['anthariksham'], baselinePopularity: 0.36, pickCount: 62 },
        { id: 'y18-hgpk', canonical: 'Hello Guru Prema Kosame', year: 2018, baselinePopularity: 0.38, pickCount: 69 },
        { id: 'y18-husharu', canonical: 'Husharu', year: 2018, baselinePopularity: 0.34, pickCount: 55 },
        { id: 'y18-needhinaadi', canonical: 'Needhi Naadi Oke Katha', year: 2018, baselinePopularity: 0.32, pickCount: 49 },
        { id: 'y18-krishnarjuna', canonical: 'Krishnarjuna Yudham', year: 2018, baselinePopularity: 0.35, pickCount: 58 },
        { id: 'y18-nelaticket', canonical: 'Nela Ticket', year: 2018, baselinePopularity: 0.31, pickCount: 46 },

        // Banisa Deep Cuts
        { id: 'y18-jambalakidi', canonical: 'Jamba Lakidi Pamba', year: 2018, baselinePopularity: 0.16, pickCount: 12 },
        { id: 'y18-naanuvve', canonical: 'Naa Nuvve', year: 2018, baselinePopularity: 0.16, pickCount: 12 },
        { id: 'y18-rangulavatnam', canonical: 'Rangula Ratnam', year: 2018, baselinePopularity: 0.16, pickCount: 12 },
        { id: 'y18-aatagallu', canonical: 'Aatagallu', year: 2018, baselinePopularity: 0.15, pickCount: 11 },
        { id: 'y18-bhairavageetha', canonical: 'Bhairava Geetha', year: 2018, baselinePopularity: 0.15, pickCount: 11 },
        { id: 'y18-idamjagath', canonical: 'Idam Jagath', year: 2018, baselinePopularity: 0.15, pickCount: 11 },
        { id: 'y18-manu', canonical: 'Manu', year: 2018, baselinePopularity: 0.15, pickCount: 11 },
        { id: 'y18-sivakasipuram', canonical: 'Siva Kasipuram', year: 2018, baselinePopularity: 0.02, pickCount: 1 },
        { id: 'y18-desamlo', canonical: 'Desamlo Dongalu Paddaru', year: 2018, baselinePopularity: 0.02, pickCount: 1 },
        { id: 'y18-hyderabadlove', canonical: 'Hyderabad Love Story', year: 2018, baselinePopularity: 0.16, pickCount: 12 },
        { id: 'y18-vijetha', canonical: 'Vijetha', year: 2018, baselinePopularity: 0.24, pickCount: 28 },
        { id: 'y18-pantham', canonical: 'Pantham', year: 2018, baselinePopularity: 0.25, pickCount: 30 },
      ],
    },

    // =========================================================================
    // ROUND 7 — K. RAGHAVENDRA RAO (DIRECTOR FILMOGRAPHY)
    // =========================================================================
    {
      id: 'd3-r7-raghavendrarao',
      roundNumber: 7,
      category: 'Director Filmography',
      shortLabel: 'K. Raghavendra Rao',
      prompt: 'Name a Telugu movie directed by K. Raghavendra Rao.',
      placeholder: 'Type a KRR-directed Telugu film…',
      mostObviousPick: 'Jagadeka Veerudu Athiloka Sundari',
      maxTier: 'banisa',
      catalogQuery: { director: 'K. Raghavendra Rao' },
      genericMissHint: 'Not recognized as a K. Raghavendra Rao film — think of Darshakendra classics!',
      traps: [
        {
          terms: ['baahubali', 'rrr', 'magadheera', 'eega', 'chatrapathi', 'yamadonga'],
          message: 'That was directed by S. S. Rajamouli (KRR’s protégé!), not K. Raghavendra Rao!',
        },
        {
          terms: ['darshakendra', 'raghavendra rao', 'krr', 'k raghavendra rao'],
          message: 'Name a movie directed by him, not K. Raghavendra Rao’s name!',
        },
        {
          terms: ['indra', 'samarasimha reddy', 'narasimha naidu', 'bobbili raja'],
          message: 'Massive mass hit, but that’s B. Gopal — not K. Raghavendra Rao!',
        },
      ],
      answers: [
        // Routine
        { id: 'krr-studentno1', canonical: 'Student No: 1', year: 2001, aliases: ['student no 1', 'student number 1'], baselinePopularity: 0.71, pickCount: 242 },
        { id: 'krr-gharanamogudu', canonical: 'Gharana Mogudu', year: 1992, baselinePopularity: 0.62, pickCount: 185 },
        { id: 'krr-omnamo', canonical: 'Om Namo Venkatesaya', year: 2017, baselinePopularity: 0.59, pickCount: 167 },
        { id: 'krr-jvas', canonical: 'Jagadeka Veerudu Athiloka Sundari', year: 1990, aliases: ['jvas', 'jagadeka veerudu atiloka sundari'], baselinePopularity: 0.55, pickCount: 145 },
        { id: 'krr-gangotri', canonical: 'Gangotri', year: 2003, baselinePopularity: 0.55, pickCount: 145 },
        { id: 'krr-srimanjunatha', canonical: 'Sri Manjunatha', year: 2001, baselinePopularity: 0.54, pickCount: 140 },

        // Cinephile
        { id: 'krr-annamayya', canonical: 'Annamayya', year: 1997, baselinePopularity: 0.46, pickCount: 102 },
        { id: 'krr-rajakumarudu', canonical: 'Rajakumarudu', year: 1999, baselinePopularity: 0.46, pickCount: 102 },
        { id: 'krr-coolieno1', canonical: 'Coolie No.1', year: 1991, aliases: ['coolie no 1'], baselinePopularity: 0.39, pickCount: 73 },
        { id: 'krr-rowdyalludu', canonical: 'Rowdy Alludu', year: 1991, baselinePopularity: 0.39, pickCount: 73 },
        { id: 'krr-allarimogudu', canonical: 'Allari Mogudu', year: 1992, baselinePopularity: 0.38, pickCount: 69 },
        { id: 'krr-pellisandadi', canonical: 'Pelli Sandadi', year: 1996, baselinePopularity: 0.38, pickCount: 69 },
        { id: 'krr-sriramadasu', canonical: 'Sri Ramadasu', year: 2006, baselinePopularity: 0.36, pickCount: 62 },
        { id: 'krr-allaripriyudu', canonical: 'Allari Priyudu', year: 1993, baselinePopularity: 0.34, pickCount: 55 },
        { id: 'krr-majorchandrakanth', canonical: 'Major Chandrakanth', year: 1993, baselinePopularity: 0.32, pickCount: 49 },
        { id: 'krr-adaviramuudu', canonical: 'Adavi Ramudu', year: 1977, baselinePopularity: 0.25, pickCount: 30 },

        // Cult Fan
        { id: 'krr-allaribullodu', canonical: 'Allari Bullodu', year: 2005, baselinePopularity: 0.30, pickCount: 43 },
        { id: 'krr-padaharella', canonical: 'Padaharella Vayasu', year: 1978, baselinePopularity: 0.29, pickCount: 40 },
        { id: 'krr-sundarakanda', canonical: 'Sundarakanda', year: 1992, baselinePopularity: 0.29, pickCount: 40 },
        { id: 'krr-pandurangadu', canonical: 'Pandurangadu', year: 2008, baselinePopularity: 0.27, pickCount: 35 },
        { id: 'krr-jhummandi', canonical: 'Jhummandi Naadam', year: 2010, aliases: ['jhummandi nadam'], baselinePopularity: 0.27, pickCount: 35 },
        { id: 'krr-shirdisai', canonical: 'Shirdi Sai', year: 2012, baselinePopularity: 0.27, pickCount: 35 },
        { id: 'krr-muggurumonagallu', canonical: 'Mugguru Monagallu', year: 1994, baselinePopularity: 0.26, pickCount: 32 },
        { id: 'krr-subash', canonical: 'Subash Chandra Bose', year: 2005, aliases: ['subhash chandra bose'], baselinePopularity: 0.26, pickCount: 32 },
        { id: 'krr-kaliyugapandavulu', canonical: 'Kaliyuga Pandavulu', year: 1986, baselinePopularity: 0.24, pickCount: 28 },
        { id: 'krr-iddarumitrulu', canonical: 'Iddaru Mitrulu', year: 1999, baselinePopularity: 0.23, pickCount: 25 },
        { id: 'krr-aakhariporatam', canonical: 'Aakhari Poratam', year: 1988, baselinePopularity: 0.22, pickCount: 23 },
        { id: 'krr-kondaveetisimham', canonical: 'Kondaveeti Simham', year: 1981, baselinePopularity: 0.18, pickCount: 16 },
        { id: 'krr-vetagadu', canonical: 'Vetagadu', year: 1979, baselinePopularity: 0.17, pickCount: 14 },
        { id: 'krr-justicechowdary', canonical: 'Justice Chowdary', year: 1982, baselinePopularity: 0.17, pickCount: 14 },
        { id: 'krr-bobbilirahmanna', canonical: 'Bobbili Brahmanna', year: 1984, baselinePopularity: 0.17, pickCount: 14 },
        { id: 'krr-bombaypriyudu', canonical: 'Bombay Priyudu', year: 1996, baselinePopularity: 0.17, pickCount: 14 },
        { id: 'krr-sahasaveerudu', canonical: 'Sahasa Veerudu Sagara Kanya', year: 1996, baselinePopularity: 0.17, pickCount: 14 },

        // Banisa Deep Cuts
        { id: 'krr-devatha', canonical: 'Devatha', year: 1982, baselinePopularity: 0.16, pickCount: 12 },
        { id: 'krr-agniparvatam', canonical: 'Agni Parvatam', year: 1985, baselinePopularity: 0.16, pickCount: 12 },
        { id: 'krr-kondaveetiraja', canonical: 'Kondaveeti Raja', year: 1986, baselinePopularity: 0.16, pickCount: 12 },
        { id: 'krr-sakthi', canonical: 'Sakthi', year: 1983, baselinePopularity: 0.10, pickCount: 5 },
        { id: 'krr-nindunoorellu', canonical: 'Nindu Noorellu', year: 1979, baselinePopularity: 0.09, pickCount: 4 },
        { id: 'krr-gajadonga', canonical: 'Gaja Donga', year: 1981, baselinePopularity: 0.08, pickCount: 3 },
        { id: 'krr-mosagadu', canonical: 'Mosagadu', year: 1980, baselinePopularity: 0.07, pickCount: 2 },
        { id: 'krr-vajrayudham', canonical: 'Vajrayudham', year: 1985, baselinePopularity: 0.05, pickCount: 1 },
        { id: 'krr-ravanabrahma', canonical: 'Ravana Brahma', year: 1986, baselinePopularity: 0.02, pickCount: 1 },
      ],
    },
  ],
});

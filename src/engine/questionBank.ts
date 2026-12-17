import {
  QuestionBankEntry,
  QuestionDifficulty,
  QuestionSectionId,
} from '../types/catalog';
import { RoundPrompt } from '../types/game';
import { buildRoundAnswersFromCatalog } from './catalogEngine';
import { CURATED_GENRES_AND_WORLDS } from '../data/curatedGenresAndWorlds';
import { CURATED_PLOTS_AND_MILESTONES } from '../data/curatedPlotsAndMilestones';

const NEUTRAL_PLACEHOLDER = 'Type a Telugu movie…';

/**
 * Reel 01 — Modern Stars (90s–present household leads, heroines & scene-stealers).
 * Excludes vintage/black-and-white legends so casual viewers always have instant recall,
 * while Banisas can dig into early/cult deep cuts.
 */
const MODERN_STARS: Array<{
  name: string;
  label: string;
  difficulty: QuestionDifficulty;
  subType: 'lead-hero' | 'lead-heroine' | 'scene-stealer';
  aliases?: string[];
}> = [
  // Household Lead Heroes (Casual)
  { name: 'Chiranjeevi', label: 'Chiranjeevi', difficulty: 'casual', subType: 'lead-hero', aliases: ['megastar', 'chiru'] },
  { name: 'Venkatesh', label: 'Venkatesh', difficulty: 'casual', subType: 'lead-hero', aliases: ['venky', 'victory venkatesh'] },
  { name: 'Nandamuri Balakrishna', label: 'Nandamuri Balakrishna', difficulty: 'casual', subType: 'lead-hero', aliases: ['balayya', 'nbk', 'natasimham'] },
  { name: 'Nagarjuna', label: 'Nagarjuna', difficulty: 'casual', subType: 'lead-hero', aliases: ['nag', 'yuva samrat'] },
  { name: 'Mahesh Babu', label: 'Mahesh Babu', difficulty: 'casual', subType: 'lead-hero', aliases: ['superstar', 'prince', 'mb'] },
  { name: 'Pawan Kalyan', label: 'Pawan Kalyan', difficulty: 'casual', subType: 'lead-hero', aliases: ['pk', 'power star', 'pspk'] },
  { name: 'Prabhas', label: 'Prabhas', difficulty: 'casual', subType: 'lead-hero', aliases: ['rebel star', 'darling'] },
  { name: 'Allu Arjun', label: 'Allu Arjun', difficulty: 'casual', subType: 'lead-hero', aliases: ['bunny', 'icon star', 'aa'] },
  { name: 'Jr. NTR', label: 'Jr. NTR', difficulty: 'casual', subType: 'lead-hero', aliases: ['tarak', 'young tiger'] },
  { name: 'Ram Charan', label: 'Ram Charan', difficulty: 'casual', subType: 'lead-hero', aliases: ['mega power star', 'global star'] },
  { name: 'Ravi Teja', label: 'Ravi Teja', difficulty: 'casual', subType: 'lead-hero', aliases: ['mass maharaja'] },
  { name: 'Nani', label: 'Nani', difficulty: 'casual', subType: 'lead-hero', aliases: ['natural star'] },
  { name: 'Vijay Deverakonda', label: 'Vijay Deverakonda', difficulty: 'casual', subType: 'lead-hero', aliases: ['rowdy', 'vd'] },
  { name: 'Naga Chaitanya', label: 'Naga Chaitanya', difficulty: 'casual', subType: 'lead-hero', aliases: ['chay'] },
  { name: 'Ram Pothineni', label: 'Ram Pothineni', difficulty: 'casual', subType: 'lead-hero', aliases: ['rapo'] },
  { name: 'Nithiin', label: 'Nithiin', difficulty: 'casual', subType: 'lead-hero', aliases: ['nitin'] },
  { name: 'Sharwanand', label: 'Sharwanand', difficulty: 'casual', subType: 'lead-hero', aliases: ['sharwa'] },
  { name: 'Gopichand', label: 'Gopichand', difficulty: 'casual', subType: 'lead-hero', aliases: ['macho star'] },
  { name: 'Rajendra Prasad', label: 'Rajendra Prasad', difficulty: 'casual', subType: 'lead-hero', aliases: ['nata kireeti'] },
  { name: 'Jagapathi Babu', label: 'Jagapathi Babu', difficulty: 'casual', subType: 'lead-hero', aliases: ['jaggu bhai'] },
  { name: 'Srikanth', label: 'Srikanth', difficulty: 'casual', subType: 'lead-hero' },
  { name: 'Sunil', label: 'Sunil', difficulty: 'casual', subType: 'lead-hero' },
  { name: 'Allari Naresh', label: 'Allari Naresh', difficulty: 'casual', subType: 'lead-hero' },
  { name: 'Varun Tej', label: 'Varun Tej', difficulty: 'casual', subType: 'lead-hero' },
  { name: 'Sai Dharam Tej', label: 'Sai Dharam Tej', difficulty: 'casual', subType: 'lead-hero', aliases: ['sai durgha tej'] },
  { name: 'Adivi Sesh', label: 'Adivi Sesh', difficulty: 'casual', subType: 'lead-hero' },
  { name: 'Vishwak Sen', label: 'Vishwak Sen', difficulty: 'casual', subType: 'lead-hero' },
  { name: 'Sundeep Kishan', label: 'Sundeep Kishan', difficulty: 'standard', subType: 'lead-hero' },
  { name: 'Nandamuri Kalyan Ram', label: 'Kalyan Ram', difficulty: 'standard', subType: 'lead-hero', aliases: ['kalyan ram'] },
  { name: 'Manchu Vishnu', label: 'Vishnu Manchu', difficulty: 'standard', subType: 'lead-hero', aliases: ['vishnu manchu'] },
  { name: 'Manchu Manoj', label: 'Manoj Manchu', difficulty: 'standard', subType: 'lead-hero', aliases: ['manoj manchu'] },
  { name: 'Sudheer Babu', label: 'Sudheer Babu', difficulty: 'standard', subType: 'lead-hero' },
  { name: 'Sree Vishnu', label: 'Sree Vishnu', difficulty: 'standard', subType: 'lead-hero' },
  { name: 'Raj Tarun', label: 'Raj Tarun', difficulty: 'standard', subType: 'lead-hero' },
  { name: 'Mohan Babu', label: 'Mohan Babu', difficulty: 'standard', subType: 'lead-hero', aliases: ['collection king'] },
  { name: 'Tarun', label: 'Tarun', difficulty: 'standard', subType: 'lead-hero' },
  { name: 'Uday Kiran', label: 'Uday Kiran', difficulty: 'standard', subType: 'lead-hero' },
  { name: 'Siddharth', label: 'Siddharth', difficulty: 'standard', subType: 'lead-hero' },

  // Modern Leading Ladies (90s–present)
  { name: 'Anushka Shetty', label: 'Anushka Shetty', difficulty: 'casual', subType: 'lead-heroine', aliases: ['sweety', 'anushka'] },
  { name: 'Samantha', label: 'Samantha', difficulty: 'casual', subType: 'lead-heroine', aliases: ['sam', 'samantha ruth prabhu'] },
  { name: 'Kajal Aggarwal', label: 'Kajal Aggarwal', difficulty: 'casual', subType: 'lead-heroine', aliases: ['kajal'] },
  { name: 'Tamannaah Bhatia', label: 'Tamannaah Bhatia', difficulty: 'casual', subType: 'lead-heroine', aliases: ['tamannaah', 'tamanna'] },
  { name: 'Rashmika Mandanna', label: 'Rashmika Mandanna', difficulty: 'casual', subType: 'lead-heroine', aliases: ['rashmika'] },
  { name: 'Pooja Hegde', label: 'Pooja Hegde', difficulty: 'casual', subType: 'lead-heroine' },
  { name: 'Shriya Saran', label: 'Shriya Saran', difficulty: 'casual', subType: 'lead-heroine', aliases: ['shriya'] },
  { name: 'Trisha', label: 'Trisha', difficulty: 'casual', subType: 'lead-heroine', aliases: ['trisha krishnan'] },
  { name: "Ileana D'Cruz", label: "Ileana D'Cruz", difficulty: 'casual', subType: 'lead-heroine', aliases: ['ileana'] },
  { name: 'Rakul Preet Singh', label: 'Rakul Preet Singh', difficulty: 'casual', subType: 'lead-heroine', aliases: ['rakul'] },
  { name: 'Raashii Khanna', label: 'Raashii Khanna', difficulty: 'casual', subType: 'lead-heroine' },
  { name: 'Keerthy Suresh', label: 'Keerthy Suresh', difficulty: 'casual', subType: 'lead-heroine' },
  { name: 'Nithya Menen', label: 'Nithya Menen', difficulty: 'casual', subType: 'lead-heroine' },
  { name: 'Anupama Parameswaran', label: 'Anupama Parameswaran', difficulty: 'standard', subType: 'lead-heroine' },
  { name: 'Lavanya Tripathi', label: 'Lavanya Tripathi', difficulty: 'standard', subType: 'lead-heroine' },
  { name: 'Regina Cassandra', label: 'Regina Cassandra', difficulty: 'standard', subType: 'lead-heroine' },
  { name: "Genelia D'Souza", label: 'Genelia', difficulty: 'casual', subType: 'lead-heroine', aliases: ['genelia'] },
  { name: 'Bhumika Chawla', label: 'Bhumika Chawla', difficulty: 'standard', subType: 'lead-heroine', aliases: ['bhumika'] },
  { name: 'Charmme Kaur', label: 'Charmme Kaur', difficulty: 'standard', subType: 'lead-heroine', aliases: ['charmi'] },
  { name: 'Sneha', label: 'Sneha', difficulty: 'standard', subType: 'lead-heroine' },
  { name: 'Ramya Krishna', label: 'Ramya Krishna', difficulty: 'casual', subType: 'lead-heroine', aliases: ['ramya krishnan'] },
  { name: 'Soundarya', label: 'Soundarya', difficulty: 'casual', subType: 'lead-heroine' },
  { name: 'Simran', label: 'Simran', difficulty: 'standard', subType: 'lead-heroine' },
  { name: 'Rambha', label: 'Rambha', difficulty: 'standard', subType: 'lead-heroine' },
  { name: 'Roja', label: 'Roja', difficulty: 'standard', subType: 'lead-heroine' },

  // Beloved Comedy & Character Scene-Stealers
  { name: 'Brahmanandam', label: 'Brahmanandam', difficulty: 'casual', subType: 'scene-stealer', aliases: ['brahmi', 'hasya brahma'] },
  { name: 'Prakash Raj', label: 'Prakash Raj', difficulty: 'casual', subType: 'scene-stealer' },
  { name: 'Ali', label: 'Ali', difficulty: 'casual', subType: 'scene-stealer' },
  { name: 'Vennela Kishore', label: 'Vennela Kishore', difficulty: 'casual', subType: 'scene-stealer' },
  { name: 'Kota Srinivasa Rao', label: 'Kota Srinivasa Rao', difficulty: 'casual', subType: 'scene-stealer' },
  { name: 'Tanikella Bharani', label: 'Tanikella Bharani', difficulty: 'standard', subType: 'scene-stealer' },
  { name: 'Rao Ramesh', label: 'Rao Ramesh', difficulty: 'casual', subType: 'scene-stealer' },
  { name: 'Posani Krishna Murali', label: 'Posani Krishna Murali', difficulty: 'standard', subType: 'scene-stealer', aliases: ['posani'] },
  { name: 'M. S. Narayana', label: 'M. S. Narayana', difficulty: 'casual', subType: 'scene-stealer', aliases: ['ms narayana'] },
  { name: 'Venu Madhav', label: 'Venu Madhav', difficulty: 'casual', subType: 'scene-stealer' },
  { name: 'Raghu Babu', label: 'Raghu Babu', difficulty: 'standard', subType: 'scene-stealer' },
  { name: 'Brahmaji', label: 'Brahmaji', difficulty: 'standard', subType: 'scene-stealer' },
  { name: 'Murali Sharma', label: 'Murali Sharma', difficulty: 'standard', subType: 'scene-stealer' },
  { name: 'Priyadarshi', label: 'Priyadarshi', difficulty: 'casual', subType: 'scene-stealer' },
  { name: 'Satya', label: 'Satya', difficulty: 'standard', subType: 'scene-stealer' },
  { name: 'Naresh', label: 'Naresh', difficulty: 'standard', subType: 'scene-stealer' },
  { name: 'Subbaraju', label: 'Subbaraju', difficulty: 'standard', subType: 'scene-stealer' },
  { name: 'Sayaji Shinde', label: 'Sayaji Shinde', difficulty: 'standard', subType: 'scene-stealer' },
  { name: 'Sonu Sood', label: 'Sonu Sood', difficulty: 'casual', subType: 'scene-stealer' },
  { name: 'Ashish Vidyarthi', label: 'Ashish Vidyarthi', difficulty: 'standard', subType: 'scene-stealer' },
  { name: 'Mukesh Rishi', label: 'Mukesh Rishi', difficulty: 'standard', subType: 'scene-stealer' },
];

/**
 * Reel 02 — 21 Strong Starting Letters (ANY word count, zero 1-word restriction!).
 * Every letter has 66–979 Telugu films in masterCatalog.json.
 */
const STARTING_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'G', 'H', 'I', 'J', 'K', 'L',
  'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V', 'Y',
];

/**
 * Reel 04 — Catalog-Verified Title Word & Pattern Themes (28 prompts, zero examples!).
 */
const TITLE_WORD_THEMES: Array<{
  key: string;
  shortLabel: string;
  prompt: string;
  difficulty: QuestionDifficulty;
  query: QuestionBankEntry['query'];
  genericMissHint: string;
}> = [
  {
    key: 'theme:number',
    shortLabel: 'Number in Title',
    prompt: 'Name a Telugu movie with a number in the title.',
    difficulty: 'casual',
    query: { hasNumberInTitle: true },
    genericMissHint: 'Title needs a number.',
  },
  {
    key: 'theme:sequel',
    shortLabel: 'Telugu Sequel',
    prompt: 'Name a Telugu sequel or Part 2 movie.',
    difficulty: 'casual',
    query: { isSequel: true },
    genericMissHint: 'Not a recognized Telugu sequel.',
  },
  {
    key: 'theme:prema-love',
    shortLabel: '“Prema / Love” Title',
    prompt: 'Name a Telugu movie with “Prema” or “Love” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['prema', 'love'] },
    genericMissHint: 'Must include “Prema” or “Love” in the title.',
  },
  {
    key: 'theme:pelli-kalyanam',
    shortLabel: '“Pelli / Kalyanam” Title',
    prompt: 'Name a Telugu movie with “Pelli” or “Kalyanam” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['pelli', 'kalyanam'] },
    genericMissHint: 'Must include “Pelli” or “Kalyanam” in the title.',
  },
  {
    key: 'theme:raja-raju',
    shortLabel: '“Raja / Raju” Title',
    prompt: 'Name a Telugu movie with “Raja” or “Raju” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['raja', 'raju'] },
    genericMissHint: 'Must include “Raja” or “Raju” in the title.',
  },
  {
    key: 'theme:babu-garu',
    shortLabel: '“Babu / Garu” Title',
    prompt: 'Name a Telugu movie with “Babu” or “Garu” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['babu', 'garu', 'gaaru'] },
    genericMissHint: 'Must include “Babu” or “Garu” in the title.',
  },
  {
    key: 'theme:reddy-naidu-rao',
    shortLabel: 'Reddy / Naidu / Rao',
    prompt: 'Name a Telugu movie with “Reddy”, “Naidu”, “Rao”, or “Varma” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['reddy', 'naidu', 'rao', 'varma'] },
    genericMissHint: 'Must include Reddy, Naidu, Rao, or Varma.',
  },
  {
    key: 'theme:simham-puli',
    shortLabel: '“Simham / Puli” Title',
    prompt: 'Name a Telugu movie with “Simham”, “Simha”, or “Puli” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['simham', 'simha', 'puli'] },
    genericMissHint: 'Must include Simham, Simha, or Puli.',
  },
  {
    key: 'theme:rowdy-don-mass',
    shortLabel: '“Rowdy / Don / Mass”',
    prompt: 'Name a Telugu movie with “Rowdy”, “Don”, “Dada”, or “Mass” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['rowdy', 'don', 'mass', 'gangster', 'dada'] },
    genericMissHint: 'Must include Rowdy, Don, Dada, or Mass.',
  },
  {
    key: 'theme:nuvvu-nenu',
    shortLabel: '“Nuvvu / Nenu” Title',
    prompt: 'Name a Telugu movie with “Nuvvu”, “Nuvve”, “Nenu”, or “Nene” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['nuvvu', 'nenu', 'nuvve', 'nene'] },
    genericMissHint: 'Must include Nuvvu, Nuvve, Nenu, or Nene.',
  },
  {
    key: 'theme:naa-maa',
    shortLabel: '“Naa / Maa” Title',
    prompt: 'Name a Telugu movie with “Naa” or “Maa” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['naa', 'maa'] },
    genericMissHint: 'Must include “Naa” or “Maa” in the title.',
  },
  {
    key: 'theme:oka-okka',
    shortLabel: '“Oka / Okka” Title',
    prompt: 'Name a Telugu movie with “Oka”, “Okka”, or “Oke” in the title.',
    difficulty: 'standard',
    query: { titleIncludesAny: ['oka', 'okka', 'okkadu', 'oke'] },
    genericMissHint: 'Must include Oka, Okka, or Oke.',
  },
  {
    key: 'theme:manasu-gunde',
    shortLabel: 'Heart / Mind Title',
    prompt: 'Name a Telugu movie with “Manasu”, “Gunde”, “Hridayam”, or “Pranam” in the title.',
    difficulty: 'standard',
    query: { titleIncludesAny: ['manasu', 'gunde', 'hridayam', 'pranam', 'manasulu'] },
    genericMissHint: 'Must include Manasu, Gunde, Hridayam, or Pranam.',
  },
  {
    key: 'theme:amma-nanna',
    shortLabel: '“Amma / Nanna” Title',
    prompt: 'Name a Telugu movie with “Amma” or “Nanna” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['amma', 'nanna', 'talli', 'tandri'] },
    genericMissHint: 'Must include “Amma” or “Nanna” in the title.',
  },
  {
    key: 'theme:anna-thammudu',
    shortLabel: 'Sibling Word Title',
    prompt: 'Name a Telugu movie with “Anna”, “Thammudu”, “Brother”, “Akka”, or “Chelli” in the title.',
    difficulty: 'standard',
    query: {
      titleIncludesAny: [
        'anna', 'annayya', 'annagaru', 'thammudu', 'tammudu', 'brother',
        'akka', 'chelli', 'chellamma', 'sister',
      ],
    },
    genericMissHint: 'Must include Anna, Thammudu, Brother, Akka, or Chelli.',
  },
  {
    key: 'theme:mama-alludu-bava',
    shortLabel: '“Mama / Alludu / Bava”',
    prompt: 'Name a Telugu movie with “Mama”, “Alludu”, “Bava”, or “Maradalu” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['mama', 'alludu', 'bava', 'maradalu'] },
    genericMissHint: 'Must include Mama, Alludu, Bava, or Maradalu.',
  },
  {
    key: 'theme:pellam-mogudu',
    shortLabel: '“Pellam / Mogudu” Title',
    prompt: 'Name a Telugu movie with “Pellam”, “Mogudu”, or “Illalu” in the title.',
    difficulty: 'casual',
    query: { titleIncludesAny: ['pellam', 'mogudu', 'illalu', 'bharya'] },
    genericMissHint: 'Must include Pellam, Mogudu, or Illalu.',
  },
  {
    key: 'theme:god-devotional',
    shortLabel: 'God / Deity in Title',
    prompt: 'Name a Telugu movie with a deity’s name in the title.',
    difficulty: 'casual',
    query: {
      titleIncludesAny: [
        'sri', 'rama', 'krishna', 'shiva', 'siva', 'hanuman', 'lakshmi',
        'devi', 'sai', 'narasimha', 'venkateswara', 'durga', 'ganesh', 'surya',
      ],
    },
    genericMissHint: 'Title needs a recognized deity name.',
  },
  {
    key: 'theme:color',
    shortLabel: 'Color in Title',
    prompt: 'Name a Telugu movie with a color in the title.',
    difficulty: 'standard',
    query: {
      titleIncludesAny: [
        'red', 'black', 'white', 'orange', 'yellow', 'blue', 'green',
        'erra', 'nalla', 'tella', 'bangaru', 'swarna', 'golden', 'pink', 'silver',
      ],
    },
    genericMissHint: 'Title needs a color word.',
  },
  {
    key: 'theme:place-city',
    shortLabel: 'City / Place in Title',
    prompt: 'Name a Telugu movie with a city, town, or region in the title.',
    difficulty: 'casual',
    query: {
      titleIncludesAny: [
        'hyderabad', 'guntur', 'vijayawada', 'vizag', 'waltair', 'bobbili', 'kondaveeti',
        'seema', 'rayalaseema', 'palnadu', 'godavari', 'america', 'london', 'dubai',
        'bombay', 'madras', 'delhi', 'kashi', 'tirupati', 'warangal', 'nellore', 'ongole',
        'kadapa', 'kurnool', 'kakinada', 'amaravathi', 'palasa', 'odela', 'falaknuma',
      ],
    },
    genericMissHint: 'Title needs a city, town, or region name.',
  },
  {
    key: 'theme:animal-bird',
    shortLabel: 'Animal / Bird in Title',
    prompt: 'Name a Telugu movie with an animal, bird, or insect in the title.',
    difficulty: 'casual',
    query: {
      titleIncludesAny: [
        'simham', 'simha', 'puli', 'eega', 'garuda', 'naga', 'kothi', 'chilaka',
        'kokila', 'gaja', 'eagle', 'tiger', 'lion', 'cobra', 'wolf', 'cheetah', 'dog',
      ],
    },
    genericMissHint: 'Title needs an animal, bird, or insect.',
  },
  {
    key: 'theme:time-festival',
    shortLabel: 'Time / Festival / Season',
    prompt: 'Name a Telugu movie with a day, season, festival, or time word in the title.',
    difficulty: 'standard',
    query: {
      titleIncludesAny: [
        'sankranthi', 'sankranti', 'ugadi', 'deepavali', 'ratri', 'raatri', 'roju',
        'rojulu', 'nimisham', 'kshanam', 'varsham', 'vasantham', 'summer', 'night',
        'morning', 'sunday', 'monday', 'saturday', 'sanivaaram', 'mangalavaaram',
        'december', 'january', 'april', 'may',
      ],
    },
    genericMissHint: 'Title needs a day, festival, season, or time word.',
  },
  {
    key: 'theme:police-officer',
    shortLabel: 'Police / Rank in Title',
    prompt: 'Name a Telugu movie with a police or military rank in the title.',
    difficulty: 'standard',
    query: {
      titleIncludesAny: [
        'police', 'inspector', 'officer', 'captain', 'major', 'commando', 'constable', 'cop',
      ],
    },
    genericMissHint: 'Title needs a police or military rank.',
  },
  {
    key: 'theme:donga-killer',
    shortLabel: '“Donga / Killer / Hunter”',
    prompt: 'Name a Telugu movie with “Donga”, “Killer”, “Rakshasudu”, or “Hunter” in the title.',
    difficulty: 'standard',
    query: {
      titleIncludesAny: ['donga', 'killer', 'murder', 'thief', 'rakshasudu', 'rakshasi', 'hunter', 'sniper'],
    },
    genericMissHint: 'Title needs Donga, Killer, Rakshasudu, or Hunter.',
  },
  {
    key: 'theme:bangaru-ratnam',
    shortLabel: 'Gold / Gem in Title',
    prompt: 'Name a Telugu movie with “Bangaru”, “Swarna”, “Ratnam”, or “Muthyam” in the title.',
    difficulty: 'standard',
    query: {
      titleIncludesAny: ['bangaru', 'bangaram', 'swarna', 'ratnam', 'mutyam', 'muthyam', 'vajram', 'manikyam'],
    },
    genericMissHint: 'Title needs Bangaru, Swarna, Ratnam, or Muthyam.',
  },
  {
    key: 'theme:chinna-pedda',
    shortLabel: '“Chinna / Pedda” Title',
    prompt: 'Name a Telugu movie with “Chinna”, “Pedda”, “Chitti”, or “Pilla” in the title.',
    difficulty: 'standard',
    query: { titleIncludesAny: ['chinna', 'pedda', 'chitti', 'pilla'] },
    genericMissHint: 'Must include Chinna, Pedda, Chitti, or Pilla.',
  },
  {
    key: 'theme:intlo-ooru',
    shortLabel: '“Intlo / Ooru / Bazaar”',
    prompt: 'Name a Telugu movie with “Intlo”, “Illu”, “Ooru”, “Veedhi”, or “Bazaar” in the title.',
    difficulty: 'standard',
    query: { titleIncludesAny: ['intlo', 'illu', 'ooru', 'voori', 'veedhi', 'bazaar', 'galli'] },
    genericMissHint: 'Must include Intlo, Illu, Ooru, Veedhi, or Bazaar.',
  },
  {
    key: 'theme:surya-chandra',
    shortLabel: 'Sun / Moon / Sky Title',
    prompt: 'Name a Telugu movie with “Surya”, “Chandra”, “Vennela”, or “Akasham” in the title.',
    difficulty: 'standard',
    query: {
      titleIncludesAny: ['surya', 'chandra', 'akasham', 'aakasham', 'chukkalu', 'vennela', 'chandamama', 'tara'],
    },
    genericMissHint: 'Must include Surya, Chandra, Vennela, or Akasham.',
  },
];

/**
 * Reel 06 — Modern Eras & Multi-Year Windows (Living memory only, zero fragile single-year prompts).
 */
const MODERN_ERAS: Array<{
  key: string;
  shortLabel: string;
  prompt: string;
  difficulty: QuestionDifficulty;
  yearRange: [number, number];
}> = [
  {
    key: 'era:2020s',
    shortLabel: '2020s Era (2020–25)',
    prompt: 'Name a Telugu movie from the 2020s (2020–2025).',
    difficulty: 'casual',
    yearRange: [2020, 2025],
  },
  {
    key: 'era:2010s',
    shortLabel: '2010s Era (2010–19)',
    prompt: 'Name a Telugu movie from the 2010s (2010–2019).',
    difficulty: 'casual',
    yearRange: [2010, 2019],
  },
  {
    key: 'era:2000s',
    shortLabel: '2000s Era (2000–09)',
    prompt: 'Name a Telugu movie from the 2000s (2000–2009).',
    difficulty: 'casual',
    yearRange: [2000, 2009],
  },
  {
    key: 'era:1990s',
    shortLabel: '1990s Era (1990–99)',
    prompt: 'Name a Telugu movie from the 1990s (1990–1999).',
    difficulty: 'standard',
    yearRange: [1990, 1999],
  },
  {
    key: 'era:2024-2025',
    shortLabel: '2024–2025 Release',
    prompt: 'Name a Telugu movie released in 2024 or 2025.',
    difficulty: 'casual',
    yearRange: [2024, 2025],
  },
  {
    key: 'era:2022-2023',
    shortLabel: '2022–2023 Release',
    prompt: 'Name a Telugu movie released in 2022 or 2023.',
    difficulty: 'casual',
    yearRange: [2022, 2023],
  },
  {
    key: 'era:2015-2019',
    shortLabel: '2015–2019 Release',
    prompt: 'Name a Telugu movie released between 2015 and 2019.',
    difficulty: 'standard',
    yearRange: [2015, 2019],
  },
  {
    key: 'era:2010-2014',
    shortLabel: '2010–2014 Release',
    prompt: 'Name a Telugu movie released between 2010 and 2014.',
    difficulty: 'standard',
    yearRange: [2010, 2014],
  },
  {
    key: 'era:2005-2009',
    shortLabel: '2005–2009 Release',
    prompt: 'Name a Telugu movie released between 2005 and 2009.',
    difficulty: 'standard',
    yearRange: [2005, 2009],
  },
  {
    key: 'era:2000-2004',
    shortLabel: '2000–2004 Release',
    prompt: 'Name a Telugu movie released between 2000 and 2004.',
    difficulty: 'standard',
    yearRange: [2000, 2004],
  },
];

/**
 * Reel 07 — Remakes & Top Household Modern Directors.
 */
const REMAKE_PROMPTS: Array<{
  key: string;
  langs: string[];
  label: string;
  prompt: string;
  difficulty: QuestionDifficulty;
}> = [
  {
    key: 'remake:tamil-malayalam',
    langs: ['Tamil', 'Malayalam'],
    label: 'Tamil / Malayalam Remake',
    prompt: 'Name a Telugu movie that is a remake of a Tamil or Malayalam film.',
    difficulty: 'casual',
  },
  {
    key: 'remake:tamil',
    langs: ['Tamil'],
    label: 'Tamil Remake',
    prompt: 'Name a Telugu movie that is a remake of a Tamil film.',
    difficulty: 'standard',
  },
  {
    key: 'remake:malayalam',
    langs: ['Malayalam'],
    label: 'Malayalam Remake',
    prompt: 'Name a Telugu movie that is a remake of a Malayalam film.',
    difficulty: 'standard',
  },
  {
    key: 'remake:hindi',
    langs: ['Hindi'],
    label: 'Hindi Remake',
    prompt: 'Name a Telugu movie that is a remake of a Hindi film.',
    difficulty: 'standard',
  },
];

const HOUSEHOLD_DIRECTORS: Array<{
  name: string;
  label: string;
  difficulty: QuestionDifficulty;
}> = [
  { name: 'S. S. Rajamouli', label: 'S. S. Rajamouli', difficulty: 'casual' },
  { name: 'Trivikram Srinivas', label: 'Trivikram Srinivas', difficulty: 'casual' },
  { name: 'Sukumar', label: 'Sukumar', difficulty: 'casual' },
  { name: 'Puri Jagannadh', label: 'Puri Jagannadh', difficulty: 'casual' },
  { name: 'Boyapati Srinu', label: 'Boyapati Srinu', difficulty: 'casual' },
  { name: 'Anil Ravipudi', label: 'Anil Ravipudi', difficulty: 'casual' },
  { name: 'Sekhar Kammula', label: 'Sekhar Kammula', difficulty: 'casual' },
  { name: 'Koratala Siva', label: 'Koratala Siva', difficulty: 'casual' },
  { name: 'Srinu Vaitla', label: 'Srinu Vaitla', difficulty: 'casual' },
  { name: 'V. V. Vinayak', label: 'V. V. Vinayak', difficulty: 'standard' },
  { name: 'Harish Shankar', label: 'Harish Shankar', difficulty: 'standard' },
  { name: 'Surender Reddy', label: 'Surender Reddy', difficulty: 'standard' },
  { name: 'Krish Jagarlamudi', label: 'Krish Jagarlamudi', difficulty: 'standard' },
  { name: 'Maruthi', label: 'Maruthi', difficulty: 'standard' },
  { name: 'Teja', label: 'Teja', difficulty: 'standard' },
  { name: 'Krishna Vamsi', label: 'Krishna Vamsi', difficulty: 'standard' },
  { name: 'Ram Gopal Varma', label: 'Ram Gopal Varma', difficulty: 'standard' },
  { name: 'Gunasekhar', label: 'Gunasekhar', difficulty: 'standard' },
  { name: 'K. Vijaya Bhaskar', label: 'K. Vijaya Bhaskar', difficulty: 'standard' },
];

let cachedBank: QuestionBankEntry[] | null = null;

/**
 * Unified, Puffer-Party-ready Telugu Cinema Question Bank (~250+ pure movie-title prompts).
 * Zero music directors, zero banners, zero iconic characters, zero vintage stars,
 * zero 1-word letter traps, zero mechanical combos, and zero examples in prompts.
 */
export function getQuestionBank(): QuestionBankEntry[] {
  if (cachedBank) return cachedBank;

  const entries: QuestionBankEntry[] = [];

  // REEL 01 — Modern Stars
  for (const star of MODERN_STARS) {
    entries.push({
      key: `star:${star.name}`,
      section: 'modern-stars',
      reelSlot: 1,
      subType: star.subType,
      category: 'Star Cast',
      shortLabel: `${star.label} Movie`,
      prompt: `Name a Telugu movie starring ${star.label}.`,
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: star.difficulty,
      query: { actor: star.name },
      traps: [
        {
          terms: [star.name.toLowerCase(), ...(star.aliases ?? [])],
          message: `Name a ${star.label} film, not the actor.`,
        },
      ],
      genericMissHint: `Not in ${star.label}’s Telugu filmography.`,
      minAnswers: 14,
    });
  }

  // REEL 02 — Starting Letters (ANY word count!) + Title Length Structures
  for (const letter of STARTING_LETTERS) {
    entries.push({
      key: `letter:${letter}`,
      section: 'alphabet-length',
      reelSlot: 2,
      subType: 'starting-letter',
      category: 'Starting Letter',
      shortLabel: `Starts with “${letter}”`,
      prompt: `Name a Telugu movie starting with “${letter}”.`,
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: 'casual',
      constraints: { startsWith: letter.toLowerCase() },
      query: { constraints: { startsWith: letter.toLowerCase() } },
      genericMissHint: `Not a recognized Telugu film starting with “${letter}”.`,
      minAnswers: 50,
    });
  }

  entries.push(
    {
      key: 'length:one-word',
      section: 'alphabet-length',
      reelSlot: 2,
      subType: 'title-length',
      category: 'Title Length',
      shortLabel: 'One-Word Title',
      prompt: 'Name a Telugu movie with a one-word title.',
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: 'casual',
      constraints: { exactWords: 1 },
      query: { exactWords: 1 },
      genericMissHint: 'Needs a one-word Telugu movie title.',
      minAnswers: 100,
    },
    {
      key: 'length:two-words',
      section: 'alphabet-length',
      reelSlot: 2,
      subType: 'title-length',
      category: 'Title Length',
      shortLabel: 'Two-Word Title',
      prompt: 'Name a Telugu movie with a two-word title.',
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: 'casual',
      constraints: { exactWords: 2 },
      query: { exactWords: 2 },
      genericMissHint: 'Needs a two-word Telugu movie title.',
      minAnswers: 100,
    },
    {
      key: 'length:three-words',
      section: 'alphabet-length',
      reelSlot: 2,
      subType: 'title-length',
      category: 'Title Length',
      shortLabel: 'Three-Word Title',
      prompt: 'Name a Telugu movie with a three-word title.',
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: 'casual',
      constraints: { exactWords: 3 },
      query: { exactWords: 3 },
      genericMissHint: 'Needs a three-word Telugu movie title.',
      minAnswers: 100,
    },
    {
      key: 'length:four-plus-words',
      section: 'alphabet-length',
      reelSlot: 2,
      subType: 'title-length',
      category: 'Title Length',
      shortLabel: 'Long Title (4+ Words)',
      prompt: 'Name a Telugu movie with 4 or more words in its title.',
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: 'standard',
      constraints: { minWords: 4 },
      query: { minWords: 4 },
      genericMissHint: 'Title needs at least 4 words.',
      minAnswers: 50,
    }
  );

  // REEL 03 (Genres & Settings) + REEL 04 (Curated Title Patterns)
  for (const curated of CURATED_GENRES_AND_WORLDS) {
    entries.push({
      key: curated.key,
      section: curated.section,
      reelSlot: curated.reelSlot,
      subType: curated.subType,
      category: curated.category,
      shortLabel: curated.shortLabel,
      prompt: curated.prompt,
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: curated.difficulty,
      query: { curatedTitles: curated.titles },
      genericMissHint: curated.genericMissHint,
      minAnswers: 25,
    });
  }

  // REEL 04 — Catalog-Verified Title Word Themes
  for (const theme of TITLE_WORD_THEMES) {
    entries.push({
      key: theme.key,
      section: 'title-play',
      reelSlot: 4,
      subType: 'title-word',
      category: 'Title Play',
      shortLabel: theme.shortLabel,
      prompt: theme.prompt,
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: theme.difficulty,
      query: theme.query,
      genericMissHint: theme.genericMissHint,
      minAnswers: 25,
    });
  }

  // REEL 05 (Plot Hooks & Hero Roles) + REEL 06 (Curated Milestones) + REEL 07 (Casting Twists)
  for (const curated of CURATED_PLOTS_AND_MILESTONES) {
    entries.push({
      key: curated.key,
      section: curated.section,
      reelSlot: curated.reelSlot,
      subType: curated.subType,
      category: curated.category,
      shortLabel: curated.shortLabel,
      prompt: curated.prompt,
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: curated.difficulty,
      query: { curatedTitles: curated.titles },
      genericMissHint: curated.genericMissHint,
      minAnswers: 25,
    });
  }

  // REEL 06 — Modern Eras & Multi-Year Windows
  for (const era of MODERN_ERAS) {
    entries.push({
      key: era.key,
      section: 'eras-milestones',
      reelSlot: 6,
      subType: 'era-window',
      category: 'Eras & Milestones',
      shortLabel: era.shortLabel,
      prompt: era.prompt,
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: era.difficulty,
      query: { yearRange: era.yearRange },
      genericMissHint: `Not a ${era.yearRange[0]}–${era.yearRange[1]} Telugu film.`,
      minAnswers: 60,
    });
  }

  // REEL 07 — Remakes
  for (const remake of REMAKE_PROMPTS) {
    entries.push({
      key: remake.key,
      section: 'casting-directors',
      reelSlot: 7,
      subType: 'remake',
      category: 'Remake Radar',
      shortLabel: remake.label,
      prompt: remake.prompt,
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: remake.difficulty,
      query: { remakeOfLangs: remake.langs },
      genericMissHint: `Not a Telugu remake from ${remake.langs.join('/')}.`,
      minAnswers: 15,
    });
  }

  // REEL 07 — Top Household Directors
  for (const dir of HOUSEHOLD_DIRECTORS) {
    entries.push({
      key: `director:${dir.name}`,
      section: 'casting-directors',
      reelSlot: 7,
      subType: 'director',
      category: 'Director’s Cut',
      shortLabel: dir.label,
      prompt: `Name a Telugu movie directed by ${dir.label}.`,
      placeholder: NEUTRAL_PLACEHOLDER,
      difficulty: dir.difficulty,
      query: { director: dir.name },
      traps: [
        {
          terms: [dir.name.toLowerCase()],
          message: `Name a ${dir.label} film, not the director.`,
        },
      ],
      genericMissHint: `Not directed by ${dir.label}.`,
      minAnswers: 7,
    });
  }

  cachedBank = entries;
  return cachedBank;
}

export function getQuestionsByReelSlot(slot: 1 | 2 | 3 | 4 | 5 | 6 | 7): QuestionBankEntry[] {
  return getQuestionBank().filter((q) => q.reelSlot === slot);
}

export function getQuestionsBySection(section: QuestionSectionId): QuestionBankEntry[] {
  return getQuestionBank().filter((q) => q.section === section);
}

/**
 * Hydrates a QuestionBankEntry into a playable RoundPrompt backed by masterCatalog.json.
 */
export function buildRoundFromQuestion(
  entry: QuestionBankEntry,
  roundNumber: number
): RoundPrompt | null {
  const answers = buildRoundAnswersFromCatalog(entry.query);
  const minReq = entry.minAnswers ?? 10;
  if (answers.length < minReq) return null;

  const topPick = answers[0]?.canonical ?? 'Unknown';
  const maxTier: RoundPrompt['maxTier'] = answers.length >= 25 ? 'banisa' : 'cult';

  return {
    id: `qb-${entry.key}`,
    roundNumber,
    category: entry.category,
    shortLabel: entry.shortLabel,
    prompt: entry.prompt,
    placeholder: entry.placeholder,
    mostObviousPick: topPick,
    maxTier,
    ...(entry.constraints ? { constraints: entry.constraints } : {}),
    catalogQuery: entry.query,
    answers,
    traps: entry.traps ?? [],
    genericMissHint: entry.genericMissHint,
  };
}

/**
 * Future Puffer Party helper: returns every prompt whose verified Telugu answer pool
 * meets the hot-potato depth requirement (default >= 25 valid non-repeating answers).
 */
export function getPartyReadyQuestions(
  minPoolSize = 25
): Array<{ entry: QuestionBankEntry; poolSize: number }> {
  const ready: Array<{ entry: QuestionBankEntry; poolSize: number }> = [];
  for (const entry of getQuestionBank()) {
    const answers = buildRoundAnswersFromCatalog(entry.query);
    if (answers.length >= minPoolSize) {
      ready.push({ entry, poolSize: answers.length });
    }
  }
  return ready;
}

export function getQuestionBankStats(): {
  totalQuestions: number;
  bySection: Record<QuestionSectionId, number>;
  byDifficulty: Record<QuestionDifficulty, number>;
} {
  const bank = getQuestionBank();
  const bySection: Record<QuestionSectionId, number> = {
    'modern-stars': 0,
    'alphabet-length': 0,
    'genres-settings': 0,
    'title-play': 0,
    'plot-roles': 0,
    'eras-milestones': 0,
    'casting-directors': 0,
  };
  const byDifficulty: Record<QuestionDifficulty, number> = {
    casual: 0,
    standard: 0,
    banisa: 0,
  };

  for (const q of bank) {
    bySection[q.section]++;
    byDifficulty[q.difficulty]++;
  }

  return {
    totalQuestions: bank.length,
    bySection,
    byDifficulty,
  };
}

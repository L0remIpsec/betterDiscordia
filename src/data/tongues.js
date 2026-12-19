/**
 * betterDiscordia — data/tongues.js
 * The words Chaos Speak is written in. They are part of its wire format: a word's place in its
 * list is the number it stands for. Changing, moving or removing one changes what every message
 * already sent with it decodes to. New formats get new lists; these stay as they are.
 *
 * Rules the tests hold them to: the sizes below, no word twice in a list (whatever its case),
 * letters, digits, spaces and hyphens only, verbs and adjectives one word each, and the word
 * "the" nowhere in an adjective or an object (it is what a sentence is split on).
 */

/** Who does it. 125 = 5 × 5 × 5. */
export const SUBJECTS = Object.freeze([
  'Eris', 'Aneris', 'Hung Mung', 'Dr Van Van Mojo', 'Sri Syadasti',
  'Zarathud', 'The Elder Malaclypse', 'Malaclypse the Younger', 'Omar Khayyam Ravenhurst', 'Greyface',
  'The Sacred Chao', 'The Hodge', 'The Podge', 'Saint Gulik', 'Emperor Norton',
  'The Golden Apple', 'A hot dog bun', 'The Pentabarf', 'The Five Fingered Hand', 'The Bavarian Illuminati',
  'A Pope', 'Every Pope', 'The Polyfather', 'A Legionnaire Disciple', 'A Legionnaire Deacon',
  'An Ordained Priest', 'The High Priestess', 'The Paratheo-Anametamystikhood', 'The House of Apostles', 'The House of the Rising Podge',
  'The House of the Rising Hodge', 'The Bureau of Erisian Archives', 'The Council of Episkoposes', 'The Office of My High Reverence', 'The Drawer of O',
  'The Aftermath', 'Chaos', 'Discord', 'Confusion', 'Bureaucracy',
  'Sweetmorn', 'Boomtime', 'Pungenday', 'Prickle-Prickle', 'Setting Orange',
  'Saint Tib', 'Mungday', 'Mojoday', 'Syaday', 'Zaraday',
  'Maladay', 'Chaoflux', 'Discoflux', 'Confuflux', 'Bureflux',
  'Afflux', 'The Curse of Greyface', 'The Law of Fives', 'The Law of Eristic Escalation', 'The Original Snub',
  'The Aneristic Principle', 'The Eristic Principle', 'The Aneristic Illusion', 'The Eristic Illusion', 'A Chaplin',
  'The Keeper of the Sacred Chao', 'The Pebbles of Starbuck', 'A Cabal', 'A POEE Cabal', 'The Region of Thud',
  'The Turkey Curse', 'A Zenarch', 'The Honest Book of Truth', 'The Principia', 'The Fnord',
  'A Fnord', 'The Pineal Gland', 'Your Pineal Gland', 'The Goddess', 'Our Lady of Discord',
  'The Five Apostles', 'Lord Omar', 'Mal-2', 'Fang the Unwashed', 'Thomas the Gnostic',
  'Saint Yossarian', 'Saint Quixote', 'Saint Bokonon', 'The Reverend Doctor Occupant', 'Zarathud the Incorrigible',
  'Zarathud the Staunch', 'A Hermit of Thud', 'The Chao Te Ching', 'Five Tons of Flax', 'The Pentagon',
  'The Golden Apple Corps', 'The Erisian Movement', 'The Discordian Society', 'A Discordian', 'Every Discordian',
  'The POEE', 'The Legion of Dynamic Discord', 'A Legionnaire', 'The Episkopos', 'An Episkopos',
  'The Hodge-Podge', 'The Void', 'Primal Chaos', 'Pure Chaos', 'The Trojan War',
  'Zeus', 'Hera', 'Athena', 'Aphrodite', 'Paris of Troy',
  'The Wedding Feast', 'A greyfaced clerk', 'The Committee', 'The Bureau', 'The Chimpanzee',
  'The Bowling Alley', 'A Hot Dog Vendor', 'The Lost Document', 'An Official Document', 'Nobody in particular',
]);

/** What they do. 25 = 5 × 5. One word each. */
export const VERBS = Object.freeze([
  'audits', 'notarizes', 'defenestrates', 'canonizes', 'excommunicates',
  'confuses', 'enlightens', 'photocopies', 'misfiles', 'stamps',
  'countersigns', 'anoints', 'perplexes', 'rubberstamps', 'immanentizes',
  'contradicts', 'ordains', 'subpoenas', 'baptizes', 'illuminates',
  'snubs', 'juggles', 'mislabels', 'outranks', 'blesses',
]);

/** What kind. 25 = 5 × 5. One word each. */
export const ADJECTIVES = Object.freeze([
  'sacred', 'golden', 'eristic', 'aneristic', 'official',
  'unofficial', 'fnordian', 'holy', 'profane', 'confused',
  'bureaucratic', 'primordial', 'genuine', 'authorized', 'forbidden',
  'misfiled', 'pentagonal', 'chaotic', 'orderly', 'erisian',
  'illuminated', 'apocryphal', 'redundant', 'invisible', 'incorrigible',
]);

/** To what. 125 = 5 × 5 × 5. */
export const OBJECTS = Object.freeze([
  'hot dog bun', 'golden apple', 'chao', 'hodge', 'podge',
  'fnord', 'pineal gland', 'flax', 'five tons of flax', 'pentagon',
  'apple', 'document', 'memo', 'rubber stamp', 'filing cabinet',
  'paperwork', 'triplicate', 'carbon copy', 'photocopier', 'stapler',
  'paperclip', 'inkwell', 'seal', 'signature', 'countersignature',
  'bureau', 'department', 'committee', 'subcommittee', 'cabal',
  'conspiracy', 'illusion', 'principle', 'paradox', 'koan',
  'sermon', 'epistle', 'scripture', 'commandment', 'heresy',
  'schism', 'dogma', 'catma', 'miracle', 'revelation',
  'vision', 'omen', 'prophecy', 'pope card', 'hierarchy',
  'disorganization', 'order', 'disorder', 'confusion', 'aftermath',
  'calendar', 'holyday', 'season', 'weekday', 'turkey',
  'curse', 'blessing', 'snub', 'wedding', 'feast',
  'banquet', 'invitation', 'apple cart', 'horse', 'bowling alley',
  'bowling ball', 'chimpanzee', 'scroll', 'void', 'abyss',
  'grid', 'window', 'mirror', 'lens', 'map',
  'territory', 'menu', 'meal', 'sandwich', 'mustard',
  'cabbage', 'pebble', 'joke', 'riddle', 'punchline',
  'laughter', 'nonsense', 'gibberish', 'glossolalia', 'enigma',
  'number', 'law', 'loophole', 'footnote', 'appendix',
  'erratum', 'typo', 'rumor', 'secret', 'password',
  'key', 'lock', 'door', 'staircase', 'tower',
  'pyramid', 'eye', 'hand', 'finger', 'thumb',
  'legion', 'disciple', 'deacon', 'priest', 'polyfather',
  'episkopos', 'saint', 'apostle', 'goddess', 'mystery',
]);

/** The plain word salad: one word for every three base-5 digits. 125 = 5 × 5 × 5. Lowercase, one word each. */
export const SALAD = Object.freeze([
  'fnord', 'hodge', 'podge', 'chao', 'eris',
  'kallisti', 'apple', 'flax', 'bun', 'pineal',
  'pope', 'mojo', 'mung', 'zara', 'thud',
  'mal', 'omar', 'gulik', 'norton', 'hail',
  'discord', 'chaos', 'order', 'grid', 'snub',
  'curse', 'turkey', 'five', 'fives', 'flux',
  'afflux', 'sweetmorn', 'boomtime', 'pungenday', 'prickle',
  'orange', 'tib', 'saint', 'bureau', 'stamp',
  'memo', 'seal', 'cabal', 'legion', 'deacon',
  'priest', 'goddess', 'golden', 'sacred', 'eristic',
  'aneristic', 'illusion', 'paradox', 'koan', 'catma',
  'dogma', 'heresy', 'schism', 'miracle', 'vision',
  'omen', 'pebble', 'scroll', 'chimp', 'void',
  'joke', 'riddle', 'laugh', 'nonsense', 'gibber',
  'enigma', 'law', 'footnote', 'typo', 'rumor',
  'secret', 'key', 'door', 'tower', 'pyramid',
  'eye', 'hand', 'finger', 'thumb', 'apostle',
  'mystery', 'syadasti', 'zarathud', 'malaclypse', 'greyface',
  'pentabarf', 'pentagon', 'hotdog', 'mustard', 'wedding',
  'feast', 'banquet', 'horse', 'cart', 'troy',
  'paris', 'zeus', 'hera', 'athena', 'principia',
  'poee', 'episkopos', 'polyfather', 'disciple', 'yold',
  'ddate', 'aftermath', 'confusion', 'mungday', 'mojoday',
  'syaday', 'zaraday', 'maladay', 'chaoflux', 'discoflux',
  'confuflux', 'bureflux', 'erisian', 'illuminati', 'ewige',
]);

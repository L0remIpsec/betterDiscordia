/**
 * betterDiscordia — data/principia.js
 * Passages from Principia Discordia (4th edition, Malaclypse the Younger), checked against
 * Thraxx's copy. The Principia is Kopyleft: "All Rites Reversed — Reprint What You Like."
 * Only the Principia's own text is used here, not the modern introduction bound in front of it.
 * Twenty-five passages, because of course.
 */
export const PASSAGES = Object.freeze([
  { text: 'Sometimes I take humor seriously. Sometimes I take seriousness humorously. Either way is irrelevant.', source: 'Malaclypse the Younger, interview with the Greater Poop' },
  { text: 'Is Eris true? / Everything is true. / Even false things? / Even false things are true. / How can that be? / I don’t know man, I didn’t do it.', source: 'Malaclypse the Younger, interview with the Greater Poop' },
  { text: 'Do not reject these teachings as false because I am crazy. The reason that I am crazy is because they are true.', source: 'Malaclypse the Younger, interview with the Greater Poop' },
  { text: 'The answer to your question is FIVE TONS OF FLAX!', source: 'Malaclypse the Younger, interview with the Greater Poop' },
  { text: 'Be ye not lost Among Precepts of Order...', source: 'The Book of Uterus 1;5' },
  { text: 'Heaven is down. Hell is up. This is proven by the fact that the planets and stars are orderly in their movements, while down on earth we come close to the primal chaos. There are four other proofs, but I forgot them.', source: 'Josh the Dill, King Kong Kabal (page 00013)' },
  { text: 'It is my firm belief that it is a mistake to hold firm beliefs.', source: 'Page 00013' },
  { text: 'The Classical Greeks were not influenced by the Classical Greeks.', source: 'Page 00013' },
  { text: 'ALL THINGS HAPPEN IN FIVES, OR ARE DIVISIBLE BY OR ARE MULTIPLES OF FIVE, OR ARE SOMEHOW DIRECTLY OR INDIRECTLY APPROPRIATE TO 5.', source: 'The Law of Fives (page 00016)' },
  { text: 'The Law of Fives is never wrong.', source: 'The Law of Fives (page 00016)' },
  { text: 'I find the Law of Fives to be more and more manifest the harder I look.', source: 'Memo from Omar to Mal-2 (page 00016)' },
  { text: 'I am chaos. I am the substance from which your artists and scientists build rhythms. I am the spirit with which your children and clowns laugh in happy anarchy. I am chaos. I am alive, and I tell you that you are free.', source: 'Eris, The Birth of the Erisian Movement (page 00008)' },
  { text: 'She fashioned an apple of pure gold and inscribed upon it KALLISTI ("To The Prettiest One") and on the day of the fete She rolled it into the banquet hall and then left to be alone and joyously partake of a hot dog.', source: 'The Myth of the Apple of Discord (page 00017)' },
  { text: 'Being a healthy young Trojan lad, Paris promptly accepted Aphrodite’s bribe and she got the apple and he got screwed.', source: 'The Myth of the Apple of Discord (page 00017)' },
  { text: 'A Discordian Shall Always use the Official Discordian Document Numbering System.', source: 'The Pentabarf, Commandment II (page 00004)' },
  { text: 'A Discordian is Prohibited of Believing What he Reads.', source: 'The Pentabarf, Commandment V (page 00004)' },
  { text: 'IT IS SO WRITTEN! SO BE IT. HAIL DISCORDIA! PROSECUTORS WILL BE TRANSGRESSICUTED.', source: 'The Pentabarf (page 00004)' },
  { text: 'If they are our brothers, how come we can’t eat them?', source: 'Test question from Topanga Cabal (page 00004)' },
  { text: 'The Aneristic Principle is that of APPARENT ORDER; the Eristic Principle is that of APPARENT DISORDER. Both order and disorder are man made concepts and are artificial divisions of PURE CHAOS.', source: 'The Sacred Chao (page 00049)' },
  { text: 'Through a window we view chaos, and relate it to the points on our grid, and thereby understand it. The ORDER is in the GRID. That is the Aneristic Principle.', source: 'The Sacred Chao (page 00049)' },
  { text: 'In the year 1166 B.C., a malcontented hunchbrain by the name of Greyface, got it into his head that the universe was as humorless as he, and he began to teach that play was sinful because it contradicted the ways of Serious Order.', source: 'The Curse of Greyface (page 00042)' },
  { text: 'If you can master nonsense as well as you have already learned to master sense, then each will expose the other for what it is: absurdity.', source: 'Page 00075' },
  { text: 'May you be free of The Curse of Greyface. May the Goddess put twinkles in your eyes. May you have the knowledge of a sage, and the wisdom of a child.', source: 'Page 00075' },
  { text: 'A POPE is someone who is not under the authority of the authorities.', source: 'Pope Card (page 00036)' },
  { text: 'Every man, woman and child on this Earth is a genuine and authorized Pope.', source: 'Pope Card (page 00036)' },
]);

/** The Pope Card, as printed on page 00036. */
export const POPE_CARD = Object.freeze({
  lines: ['THE BEARER OF THIS CARD', 'IS A GENUINE AND AUTHORIZED', 'POPE', 'So please Treat Him Right', 'GOOD FOREVER'],
  footer: 'Genuine and authorized by The HOUSE of APOSTLES of ERIS',
  fine: 'Every man, woman and child on this Earth is a genuine and authorized Pope. Reproduce and distribute these cards freely.',
});

/** The Pentabarf commandments the plugin quotes. */
export const PENTABARF = Object.freeze({
  III: 'A Discordian is Required during his early Illumination to Go Off Alone & Partake Joyously of a Hot Dog on a Friday.',
  IV: 'A Discordian shall Partake of No Hot Dog Buns, for Such was the Solace of Our Goddess when She was Confronted with The Original Snub.',
  V: 'A Discordian is Prohibited of Believing What he Reads.',
});

export function randomPassage(random = Math.random) {
  return PASSAGES[Math.floor(random() * PASSAGES.length) % PASSAGES.length];
}

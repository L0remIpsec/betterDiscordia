/**
 * betterDiscordia — data/whollydays.js
 * Apocryphal observances. Users can append their own through the custom_whollydays setting;
 * core/holydays.js validates them against the same shape.
 *
 * season: 0 Chaos, 1 Discord, 2 Confusion, 3 Bureaucracy, 4 The Aftermath (name strings also accepted)
 * action: one of EFFECTS in core/holydays.js
 */
export const WHOLLYDAYS = Object.freeze([
  { name: 'The Mary Day', season: 0, day: 49, action: 'HALO_SACRED_CHAO', description: 'For Saint The Mary. Every Sacred Chao wears a halo.' },
  { name: 'Jake Day', season: 1, day: 23, action: 'STAMP_ODD_SIGNATURES', description: 'Bureaucratic mischief day. Your own messages get an ODD# stamp.' },
  { name: 'Defenestration of Prague Day', season: 1, day: 70, action: 'DEFENESTRATE_MODALS', description: 'Jake Day Jr. Modals leave through the window.' },
  { name: "Mid Year's Day", season: 2, day: 37, action: 'CENTER_ALIGN_TEXT', description: 'The middle of the year. Everything is centred.' },
  { name: 'Multiversal Underwear Day', season: 3, day: 3, action: 'EXPOSE_UNDERGARMENTS', description: 'Backgrounds off; the raw layout boxes show.' },
]);

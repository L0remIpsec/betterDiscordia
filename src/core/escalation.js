/**
 * betterDiscordia — core/escalation.js
 * The Law of Eristic Escalation as a pure reducer: Imposition of Order = Escalation of Chaos.
 * State is per server, decays one level per `decayMinutes`, capped at 10.
 */
export const ORDER_WEIGHTS = Object.freeze({ MESSAGE_DELETE: 1, MESSAGE_DELETE_BULK: 3, GUILD_BAN_ADD: 10 });
export const MAX_CHAOS = 10;
const POINTS_PER_LEVEL = 5;

export function emptyEscalation() {
  return { guilds: {} };
}

/** Record an act of Order. `count` lets bulk deletes weigh by size (capped). */
export function imposeOrder(state, guildId, type, now = Date.now(), count = 1, decayMinutes = 5) {
  const key = guildId ?? '@me';
  const cur = currentPoints(state, key, now, decayMinutes);
  const add = (ORDER_WEIGHTS[type] ?? 1) * Math.min(Math.max(1, count), 5);
  const points = Math.min(cur + add, MAX_CHAOS * POINTS_PER_LEVEL);
  return { guilds: { ...state.guilds, [key]: { points, at: now } } };
}

/** Points after decay. */
export function currentPoints(state, guildId, now = Date.now(), decayMinutes = 5) {
  const g = state.guilds[guildId ?? '@me'];
  if (!g) return 0;
  const levelsDecayed = Math.floor((now - g.at) / (decayMinutes * 60_000));
  return Math.max(0, g.points - levelsDecayed * POINTS_PER_LEVEL);
}

/** Chaos level 0-10 for a server right now. */
export function chaosLevel(state, guildId, now = Date.now(), decayMinutes = 5) {
  return Math.min(MAX_CHAOS, Math.floor(currentPoints(state, guildId, now, decayMinutes) / POINTS_PER_LEVEL));
}

/** CSS consequences of a chaos level. */
export function chaosEffects(level) {
  return {
    skewDeg: level === 0 ? 0 : Math.min(level, 10) * 0.5,
    comicSans: level >= 5,
    desaturate: level >= 8 ? Math.min(0.8, (level - 7) * 0.25) : 0,
  };
}

/**
 * betterDiscordia — ui/chao.js
 * A Sacred Chao drawn from scratch: the Hodge half carries the Pentagon, the Podge half the
 * Golden Apple. Uses currentColor and the --bdd-hue variable, so it follows the theme.
 */
const PENTAGON = (cx, cy, r) => Array.from({ length: 5 }, (_, i) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
  return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
}).join(' ');

export function chaoSvg({ size = 24, title = 'Sacred Chao' } = {}) {
  return `<svg class="bdd bdd-chao" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${title}" xmlns="http://www.w3.org/2000/svg">
  <title>${title}</title>
  <circle cx="50" cy="50" r="48" fill="#f5f0e1" stroke="currentColor" stroke-width="4"/>
  <path d="M50 2 A48 48 0 0 1 50 98 A24 24 0 0 1 50 50 A24 24 0 0 0 50 2 Z" fill="#1a1a1a"/>
  <g class="bdd-hodge"><polygon points="${PENTAGON(50, 74, 11)}" fill="none" stroke="#1a1a1a" stroke-width="4" stroke-linejoin="round"/></g>
  <g class="bdd-podge">
    <path d="M50 21 C43 15 35 20 36 28 C37 36 44 39 50 37 C56 39 63 36 64 28 C65 20 57 15 50 21 Z" fill="var(--bdd-hue, #ffd700)"/>
    <path d="M50 21 C50 17 52 14 55 13" fill="none" stroke="var(--bdd-hue, #ffd700)" stroke-width="2.5" stroke-linecap="round"/>
    <text x="50" y="31" font-size="5.2" font-family="Georgia, serif" font-weight="bold" text-anchor="middle" fill="#1a1a1a">KΑΛΛΙΣΤΙ</text>
  </g>
</svg>`;
}

export function appleSvg({ size = 18, title = 'Kallisti' } = {}) {
  return `<svg class="bdd bdd-apple-svg" width="${size}" height="${size}" viewBox="0 0 40 40" role="img" aria-label="${title}" xmlns="http://www.w3.org/2000/svg">
  <title>${title}</title>
  <path d="M20 11 C13 5 4 9 5 19 C6 29 13 36 20 33 C27 36 34 29 35 19 C36 9 27 5 20 11 Z" fill="var(--bdd-hue, #ffd700)" stroke="#8a6d00" stroke-width="1.5"/>
  <path d="M20 11 C20 7 22 4 26 3" fill="none" stroke="#5a3d00" stroke-width="2" stroke-linecap="round"/>
  <path d="M22 7 C26 5 30 6 31 9 C27 10 24 9 22 7 Z" fill="#4c8c2b"/>
  <text x="20" y="23" font-size="4.6" font-family="Georgia, serif" font-weight="bold" text-anchor="middle" fill="#5a3d00">KALLISTI</text>
</svg>`;
}

export function pentagonSvg(size = 12) {
  return `<svg class="bdd" width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true"><polygon points="${PENTAGON(10, 10.8, 8.5)}" fill="none" stroke="var(--bdd-hue, #ffd700)" stroke-width="2"/></svg>`;
}

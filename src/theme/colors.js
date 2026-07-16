// Palette "Crepuscule d'or" (Golden Twilight)
// Derivee des maquettes : ciel peche/violet, soleil pale, montagnes magenta,
// silhouettes violet fonce, dragon noir, chevalier cape sombre + armure grise.

export const PALETTE = {
  // Ciel (jour -> nuit) : on interpole entre ces jeux de couleurs dans le temps.
  skyDayTop: '#FF9E7D', // peche
  skyDayBottom: '#FFD9A0',
  skyDuskTop: '#F7768E', // rose crepuscule
  skyDuskBottom: '#FFC59E',
  skyNightTop: '#2A1B3D', // violet profond
  skyNightBottom: '#5B2A63',

  sun: '#FCEFA4', // soleil jaune pale
  sunGlow: '#FFE08A',
  moon: '#F3E9D2',

  // Reliefs (du plus proche au plus lointain) + faces ombrees (flat shading)
  mountainFar: '#C2547E',
  mountainFarShade: '#A8446C',
  mountainMid: '#8E3B6E',
  mountainMidShade: '#78305E',
  mountainNear: '#5A2A50',
  mountainSnow: '#FFE9D9',
  ground: '#3A1B3A',
  groundShade: '#2E1530',
  paveLight: '#6E3A62',

  // Elements decoratifs
  silhouette: '#4A214A',
  silhouetteShade: '#3A1838',
  silhouetteLight: '#5C2C5C',
  cactus: '#48213F',
  star: '#FFF7E6',
  cloud: '#FFB48A',
  cloudShade: '#E89468',

  // Chevalier
  knightCape: '#1E1E24',
  knightCapeShade: '#141418',
  knightArmor: '#8A8F98',
  knightArmorShade: '#5E636C',
  knightFur: '#D9D2C5',
  knightHair: '#C79A4B',
  knightSkin: '#E6B88A',
  knightLeather: '#8A5A2B',
  knightSword: '#C9CED6',
  knightSwordEdge: '#EEF2F7',

  // Dragon
  dragonBody: '#161119',
  dragonBodyShade: '#0C0910',
  dragonBelly: '#3A2440',
  dragonEye: '#FFB020',
  dragonFire: '#F0552E',
  dragonFireCore: '#FF8A3D',

  // UI / FX
  white: '#FFFFFF',
  ink: '#1A1024',
  gold: '#F5C451',
  goldSoft: '#F7D98B',
  tapColor: '#FFD36E', // jaune : tap simple
  doubleTapColor: '#6EC6FF', // bleu/eclair : double-tap
  mashColor: '#FF5252', // rouge vif : mash
  perfect: '#8CFFB0',
  danger: '#FF3B3B',
  hudBg: 'rgba(26, 16, 36, 0.55)',
  inputZone: 'rgba(255, 255, 255, 0.06)',
  inputZoneBorder: 'rgba(255, 214, 110, 0.35)',
};

// Couleur associee a un type de note (radar + hit-circle).
export function colorForType(type) {
  switch (type) {
    case 'double_tap':
      return PALETTE.doubleTapColor;
    case 'mash':
      return PALETTE.mashColor;
    case 'tap':
    default:
      return PALETTE.tapColor;
  }
}

// Interpolation lineaire entre deux couleurs hex (#RRGGBB).
export function lerpColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(ca.r + (cb.r - ca.r) * t);
  const g = Math.round(ca.g + (cb.g - ca.g) * t);
  const bl = Math.round(ca.b + (cb.b - ca.b) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.substring(0, 2), 16),
    g: parseInt(clean.substring(2, 4), 16),
    b: parseInt(clean.substring(4, 6), 16),
  };
}

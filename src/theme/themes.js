// ============================================================================
// THEMES / BIOMES — un jeu de couleurs par phase du scenario "Theory of
// Everything 2". Chaque theme teinte le decor et colore les cercles OSU.
// Aligne sur les PHASES de la beatmap : 1 Foret, 2 Cristal, 3 Magma,
// 4 Glace, 5 Arene finale (dragon).
// ============================================================================

export const THEMES = {
  1: {
    id: 1,
    name: 'La Foret Doree',
    tint: 'rgba(255, 170, 90, 0.0)', // crepuscule dore (pas de teinte)
    flash: 'rgba(255, 214, 130, 0.55)',
    dayNight: 0.15,
    tap: '#FFD36E',
    double: '#6EC6FF',
    slide: '#8CFFB0',
    accent: '#F5C451',
    enemy: 'darkknight', // duel d'ouverture : le chevalier noir
  },
  2: {
    id: 2,
    name: 'La Foret de Cristal',
    tint: 'rgba(150, 120, 255, 0.30)',
    flash: 'rgba(200, 170, 255, 0.6)',
    dayNight: 0.35,
    tap: '#C4A0FF',
    double: '#8CE0FF',
    slide: '#E0A0FF',
    accent: '#B98CFF',
    enemy: 'colossus',
  },
  3: {
    id: 3,
    name: 'Le Mont Magma',
    tint: 'rgba(190, 40, 20, 0.30)',
    flash: 'rgba(255, 70, 30, 0.6)',
    dayNight: 0.55,
    tap: '#FF7A3D',
    double: '#FFD36E',
    slide: '#FF4D4D',
    accent: '#FF5A2A',
    enemy: 'wolf',
  },
  4: {
    id: 4,
    name: 'Le Pont de Glace',
    tint: 'rgba(120, 220, 255, 0.26)',
    flash: 'rgba(220, 250, 255, 0.7)',
    dayNight: 0.75,
    tap: '#7FE9FF',
    double: '#FFFFFF',
    slide: '#66C6FF',
    accent: '#AEEBFF',
    enemy: 'icegolem',
  },
  5: {
    id: 5,
    name: "L'Enfer du Dragon",
    tint: 'rgba(20, 14, 4, 0.42)',
    flash: 'rgba(255, 200, 80, 0.7)',
    dayNight: 0.95,
    tap: '#FFD36E',
    double: '#FF5252',
    slide: '#FFE08A',
    accent: '#F5C451',
    enemy: 'dragon',
  },
};

export function themeForPhase(id) {
  return THEMES[id] || THEMES[1];
}

// Couleur d'une note selon son type et le theme courant.
export function noteColor(type, theme) {
  if (type === 'double_tap') return theme.double;
  if (type === 'slide') return theme.slide;
  return theme.tap;
}

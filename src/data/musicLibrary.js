// ============================================================================
// BIBLIOTHEQUE MUSICALE — pistes disponibles pour la creation de niveaux
// communautaires. Chaque piste embarque son require() (asset local).
// ============================================================================

export const MUSIC_LIBRARY = [
  {
    id: 'toe2',
    title: 'Le Petit Prince',
    subtitle: 'Electro nerveuse — la piste du Chapitre 1',
    source: require('../../assets/audio/theory_of_everything_2.mp3'),
    accent: '#B98CFF',
  },
  {
    id: 'bard',
    title: 'Exalted Bard Buff',
    subtitle: 'Ballade electro-medievale',
    source: require('../../assets/audio/exalted_bard_buff.mp3'),
    accent: '#F5C451',
  },
];

export function musicById(id) {
  return MUSIC_LIBRARY.find((m) => m.id === id) || MUSIC_LIBRARY[0];
}

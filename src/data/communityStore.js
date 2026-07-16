// ============================================================================
// COMMUNITY STORE — etat en memoire de la partie communaute (demo).
// Pas de backend : pseudo de session + niveaux seedes "faux joueurs" +
// niveaux crees pendant la session. Tout est perdu au reload (assume, demo).
//
// Un niveau : { id, name, author, musicId, themeId, difficulty, plays,
//               createdAt, durationMs, notes[] }
// Une note  : { id, timeMs, type ('tap'|'double_tap'|'slide'), dir?,
//               decor?, nx, ny }  — meme format que la campagne (OSU).
// ============================================================================

// ---- Session (pseudo choisi au lancement) ----
let pseudo = null;
export const setPseudo = (p) => { pseudo = (p || '').trim() || 'Chevalier'; };
export const getPseudo = () => pseudo;

// ---- Placement facon osu (meme spirale que la campagne) ----
const clamp = (v) => Math.max(0.08, Math.min(0.92, v));
export function osuPos(i) {
  const nx = 0.5 + 0.4 * Math.cos(i * 2.4);
  const ny = 0.44 + 0.32 * Math.sin(i * 1.7);
  return { nx: clamp(nx), ny: clamp(ny) };
}

// Pseudo-aleatoire deterministe (les seeds donnent toujours le meme niveau).
const rnd = (seed, i) => {
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Assets de decor coherents avec chaque biome (pour les niveaux seedes).
const THEME_DECORS = {
  1: ['pines', 'ruins', 'lanterns', 'windmill'],
  2: ['crystals', 'crystalTunnel', 'crystalArch', 'geode'],
  3: ['obsidian', 'lavaBridge', 'crevasse', 'lavaFalls', 'emberVents', 'magmaSpires'],
  4: ['iceSpikes', 'iceCastle', 'icePlatform', 'aurora', 'frozenStatues'],
  5: ['obsidian', 'ruins', 'crevasse', 'magmaSpires'],
};

// Genere une beatmap "faux joueur" : un input par pas (stepMs), avec
// double-taps et slides-decor saupoudres selon la seed.
function makeSeedBeatmap({ durationMs, stepMs, seed, themeId }) {
  const decors = THEME_DECORS[themeId] || THEME_DECORS[1];
  const dirs = ['up', 'down', 'left', 'right'];
  const notes = [];
  let t = 1800; // petit silence d'intro
  let i = 0;
  while (t < durationMs) {
    const r = rnd(seed, i);
    let type = 'tap';
    let dir;
    let decor;
    if (r > 0.86) {
      type = 'slide';
      dir = dirs[Math.floor(rnd(seed, i + 999) * 4)];
      decor = decors[i % decors.length];
    } else if (r > 0.68) {
      type = 'double_tap';
    }
    const note = { id: `s${seed}_${i}`, timeMs: Math.round(t), type, ...osuPos(i) };
    if (dir) note.dir = dir;
    if (decor) note.decor = decor;
    notes.push(note);
    // Respiration variable autour du pas de base (garde le rythme organique).
    t += stepMs * (0.75 + rnd(seed, i + 500) * 0.5);
    i += 1;
  }
  return notes;
}

const seedLevel = (n, extra) => ({
  plays: 0,
  createdAt: Date.now() - n * 3600 * 1000, // echelonnes dans le passe
  ...extra,
  id: `seed_${n}`,
  notes: makeSeedBeatmap({
    durationMs: extra.durationMs,
    stepMs: extra.stepMs,
    seed: n * 7 + 3,
    themeId: extra.themeId,
  }),
});

// ---- Niveaux seedes (faux joueurs, pour peupler la demo) ----
const levels = [
  seedLevel(1, { name: 'Premier Duel', author: 'MelodyKnight', musicId: 'toe2', themeId: 1, difficulty: 'Facile', durationMs: 32000, stepMs: 1400, plays: 431 }),
  seedLevel(2, { name: 'Crystal Rush', author: 'DashMaster59', musicId: 'toe2', themeId: 2, difficulty: 'Normal', durationMs: 45000, stepMs: 950, plays: 287 }),
  seedLevel(3, { name: 'Cauchemar Obsidienne', author: 'Zylux', musicId: 'toe2', themeId: 3, difficulty: 'Extreme', durationMs: 60000, stepMs: 620, plays: 152 }),
  seedLevel(4, { name: 'La Vallee Gelee', author: 'PxlQueen', musicId: 'bard', themeId: 4, difficulty: 'Normal', durationMs: 50000, stepMs: 1050, plays: 96 }),
  seedLevel(5, { name: 'Ballade du Barde', author: 'RhythmFox', musicId: 'bard', themeId: 1, difficulty: 'Facile', durationMs: 40000, stepMs: 1500, plays: 64 }),
  seedLevel(6, { name: "L'Antre du Dragon", author: 'ShadowBard', musicId: 'toe2', themeId: 5, difficulty: 'Difficile', durationMs: 55000, stepMs: 760, plays: 12 }),
];

// ---- API du store ----
let nextId = 1;

// tab : 'recent' (nouveautes) | 'top' (les plus joues)
export function getLevels(tab) {
  const sorted = [...levels];
  if (tab === 'top') sorted.sort((a, b) => b.plays - a.plays);
  else sorted.sort((a, b) => b.createdAt - a.createdAt);
  return sorted;
}

// Difficulte estimee depuis la densite de notes (a la Geometry Dash).
export function estimateDifficulty(notes, durationMs) {
  const perSec = notes.length / Math.max(1, durationMs / 1000);
  if (perSec < 0.8) return 'Facile';
  if (perSec < 1.3) return 'Normal';
  if (perSec < 1.9) return 'Difficile';
  return 'Extreme';
}

export function addLevel({ name, musicId, themeId, notes }) {
  const durationMs = notes.length ? notes[notes.length - 1].timeMs + 2500 : 5000;
  const level = {
    id: `user_${nextId++}`,
    name: (name || '').trim() || 'Sans titre',
    author: getPseudo() || 'Chevalier',
    musicId,
    themeId,
    difficulty: estimateDifficulty(notes, durationMs),
    plays: 0,
    createdAt: Date.now(),
    durationMs,
    notes,
  };
  levels.push(level);
  return level;
}

// Comptabilise une partie lancee sur un niveau (onglet "les plus joues").
export function registerPlay(id) {
  const lvl = levels.find((l) => l.id === id);
  if (lvl) lvl.plays += 1;
}

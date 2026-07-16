// ============================================================================
// BEATMAP HARDCORE — "Le Petit Prince" (piste audio : Theory of Everything 2, ~1min33)
//
// Generee a partir de la prise enregistree (src/data/recordedBeatmap.json),
// calee a la main sur la vraie piste ToE2.
//
// SCENARIO NARRATIF (5 phases). Chaque phase s'ouvre sur UN slide-cle :
//   Phase 1  La Genese        (0:00-0:11) : slide HAUT (0.3s) -> le sol pave
//                                            jaillit + le chevalier atterrit.
//   Phase 2  La Foret de Cristal (0:11-0:32) : slide DROITE -> pont violet
//                                            translucide, foret de cristaux.
//   Phase 3  Le Mont Magma     (0:32-1:02) : slide HAUT -> volcan rougeoyant,
//                                            pluie de meteores.
//   Phase 4  Le Pont de Glace  (1:02-1:29) : slide GAUCHE -> environnement
//                                            polaire, golems de glace.
//   Phase 5  L'Arene Finale    (1:29-1:32) : slide BAS -> sous la gueule du
//                                            boss, puis estocade finale.
//
// Inputs : 'tap' (lame), 'double_tap' (egide/bouclier), 'slide' (dir).
// Affichage facon OSU. Couleurs selon le THEME du biome.
//
// Note : { id, timeMs, type, dir?, visualEvent, nx, ny, combo }
// ============================================================================

import RECORDED from './recordedBeatmap.json';

// Plus de fenetre de precision au CLIC (seul l'ordre compte) — cette valeur
// ne sert plus qu'au MISS : au-dela de timeMs + HIT_WINDOW_MS, note ratee.
// Un peu large pour eviter les "miss injustes" sur les rafales serrees.
export const HIT_WINDOW_MS = 280;
// Fenetre d'apparition courte : moins de notes visibles en meme temps
// (lisibilite), fondu d'opacite rapide dans OsuHitObject/OsuSlider.
export const APPROACH_MS = 900;
// Slides-decor = notes BONUS hors sequence : apparaissent 300ms plus tot,
// faisables a tout moment tant qu'elles sont visibles, et JAMAIS penalisantes
// (pas de vie perdue si ratees — elles expirent en silence apres LATE).
export const SLIDE_EXTRA_MS = 300;
export const SLIDE_LATE_MS = 2500;
export const FADE_IN_MS = 1000; // duree du fondu d'apparition
export const RADAR_LOOKAHEAD_MS = APPROACH_MS;
// Mode DIE & RETRY pur : aucune marge. La moindre note ratee = fin de partie.
export const MAX_LIVES = 1;

// Legacy (plus utilise directement).
export const DRAG_STEPS = 5;

// ---- Source : TIMINGS de la prise, types reattribues ----
// Les timestamps du json sont repris tels quels (difficulte complete), mais
// les 'action' tap/double_tap enregistrees sont IGNOREES : on replace les
// types nous-memes selon un motif fixe (1 note sur 6 = double_tap).
// Exception : les SLIDES sont conserves tels quels — ils portent les
// directions et declenchent le decor (DECOR_EVENTS) + les ouvertures de phase.
// 9 doubles du json convertis en SLIDES-DECOR (le monde se construit plus) :
// timestamp exact -> direction du slide. Les events correspondants sont
// declares dans DECOR_EVENTS plus bas.
const DECOR_SLIDE_DIR = {
  3714: 'right', // lanternes
  8686: 'left', // moulin
  18681: 'up', // arche de cristal
  25556: 'right', // geode
  35618: 'left', // cascade de lave
  49150: 'up', // events de braises
  58360: 'right', // aiguilles de magma
  64935: 'up', // aurore boreale
  72328: 'down', // statues gelees
};

const sorted = [...RECORDED].sort((a, b) => a.timeMs - b.timeMs);
let nonSlide = 0;
const typed = sorted.map((e) => {
  // Le tout premier slide (genesis, 323ms) part a 1s : on laisse le temps de
  // le faire au demarrage (depart beaucoup moins sec).
  const timeMs = e.timeMs === 323 ? 1000 : e.timeMs;
  const decorDir = DECOR_SLIDE_DIR[e.timeMs];
  if (decorDir) return { timeMs, action: 'slide', direction: decorDir };
  if (e.action === 'slide') return { ...e, timeMs };
  nonSlide += 1;
  // Beaucoup moins de doubles (egide) : 1 note sur 6 seulement. Le reste en
  // taps classiques (lame) -> rythme plus vif et plus dynamique.
  return { timeMs, action: nonSlide % 6 === 0 ? 'double_tap' : 'tap' };
});

// Allegement du debut : entre 4s et 30s, 1 tap sur 3 saute.
let dropTap = 0;
const source = typed.filter((e) => {
  if (e.action !== 'tap' || e.timeMs < 4000 || e.timeMs > 30000) return true;
  dropTap += 1;
  return dropTap % 3 !== 0;
});
const LAST_MS = source.length ? Math.round(source[source.length - 1].timeMs) : 92565;

// Jalons temporels (ms) — cales sur la fin reelle de la prise.
export const FINAL_BLOW_AT = LAST_MS;
export const FINAL_SILENCE_AT = Math.max(0, LAST_MS - 600);
export const FADE_OUT_AT = LAST_MS; // fondu au BLANC pour l'estocade
export const FADE_OUT_MS = 1600;
export const VICTORY_AT = LAST_MS + 1500;
export const LEVEL_END_MS = VICTORY_AT;

// Phases / biomes — cales sur les slides-cles du scenario.
export const PHASES = [
  { id: 1, name: 'La Genese', startMs: 0, endMs: 11000 },
  { id: 2, name: 'La Foret de Cristal', startMs: 11000, endMs: 32900 },
  { id: 3, name: 'Le Mont Magma', startMs: 32900, endMs: 62000 },
  { id: 4, name: 'Le Pont de Glace', startMs: 62000, endMs: 89300 },
  { id: 5, name: "L'Arene Finale", startMs: 89300, endMs: VICTORY_AT + 500 },
];

// Slide-cle d'ouverture de chaque phase -> evenement narratif.
const PHASE_SLIDE_EVENT = {
  1: 'genesis', // le chemin + le heros jaillissent
  2: 'bridge', // pont de cristal
  3: 'volcano', // volcan rougeoyant
  4: 'ice', // pont de glace
  5: 'arena', // entree dans l'arene finale
};

// Slides intermediaires -> evenements de DECOR (le joueur "construit" le monde).
// Cle : timeMs exact de la note slide dans la prise enregistree.
export const DECOR_EVENTS = {
  7606: 'decor_pines', // sapins geometriques jaillissent (foret)
  15773: 'decor_ruins', // ruines de pierre, ancienne arche
  22637: 'decor_crystals', // formation de cristaux lumineux a droite
  27974: 'decor_crystal_tunnel', // tunnel de cristal -> glissade dessous
  40274: 'decor_obsidian', // pilier d'obsidienne vs eruption
  46678: 'decor_lava_bridge', // pont de roche au-dessus de la lave
  53035: 'decor_crevasse', // le sol s'effondre -> glissade
  70421: 'decor_ice_spikes', // stalagmites de glace menacantes
  77400: 'decor_ice_castle', // chateau de glace a l'horizon
  82485: 'decor_ice_platform', // plateforme volante -> saut de ravin
  // Nouvelles pieces (ex-doubles convertis, cf. DECOR_SLIDE_DIR)
  3714: 'decor_lanterns', // lanternes dorees le long du chemin
  8686: 'decor_windmill', // moulin a vent sur sa butte
  18681: 'decor_crystal_arch', // grande arche de cristal
  25556: 'decor_geode', // geode ouverte au coeur lumineux
  35618: 'decor_lava_falls', // cascade de lave
  49150: 'decor_ember_vents', // fumerolles de braises
  58360: 'decor_magma_spires', // aiguilles d'obsidienne rougeoyantes
  64935: 'decor_aurora', // aurore boreale
  72328: 'decor_frozen_statues', // chevaliers prisonniers de la glace
};

// ---- Placement facon osu (flux qui saute) ----
const clamp = (v) => Math.max(0.08, Math.min(0.92, v));
function rawPos(i) {
  const nx = 0.5 + 0.4 * Math.cos(i * 2.4);
  const ny = 0.44 + 0.32 * Math.sin(i * 1.7);
  return { nx: clamp(nx), ny: clamp(ny) };
}

// Les sliders ont une grande empreinte (trait + fleche dans les 4 directions) :
// on les garde au centre du terrain pour qu'ils ne soient pas coupes par
// les bords de l'ecran.
export const slideSafePos = (p) => ({
  nx: Math.min(0.62, Math.max(0.16, p.nx)),
  ny: Math.min(0.58, Math.max(0.2, p.ny)),
});

// ---- Anti-superposition ----
// Le terrain est plus HAUT que large : on corrige la distance verticale pour
// raisonner en "unites ecran" homogenes.
const AY = 1.38;
// Rayon normalise de l'empreinte de chaque note.
const NOTE_RADIUS = { tap: 0.14, double_tap: 0.21, slide: 0.2 };
// Deux notes dont les fenetres d'apparition se chevauchent sont AFFICHEES en
// meme temps : on garantit alors qu'elles ne se superposent PAS a l'ecran.
const OVERLAP_MS = APPROACH_MS + HIT_WINDOW_MS + 300;
const placed = []; // positions FINALES deja posees : { timeMs, type, nx, ny }

const clampField = (v) => Math.max(0.06, Math.min(0.94, v));

// Distance (en unites-x homogenes) entre deux positions normalisees.
function normDist(a, b) {
  return Math.hypot(a.nx - b.nx, (a.ny - b.ny) * AY);
}

// Cherche une position (le long de la spirale osu) qui ne chevauche AUCUNE des
// notes encore visibles. Si aucune candidate parfaite en N essais, on garde la
// "moins pire" PUIS on la POUSSE loin de la note precedente pour garantir que
// deux 'ontap' consecutifs ne se superposent jamais (source de miss injustes).
function placeNote(i, timeMs, type) {
  const rSelf = NOTE_RADIUS[type] || 0.14;
  const isSlide = type === 'slide';
  const active = placed.filter((q) => timeMs - q.timeMs < OVERLAP_MS);

  let best = null;
  let bestSlack = -Infinity;
  for (let k = 0; k < 64; k += 1) {
    let cand = rawPos(i + k * 0.41);
    if (isSlide) cand = slideSafePos(cand);
    if (active.length === 0) {
      best = cand;
      break;
    }
    let minSlack = Infinity;
    for (let j = 0; j < active.length; j += 1) {
      const q = active[j];
      const need = rSelf + (NOTE_RADIUS[q.type] || 0.14);
      const slack = normDist(cand, q) - need;
      if (slack < minSlack) minSlack = slack;
    }
    if (minSlack >= 0) {
      best = cand;
      break;
    }
    if (minSlack > bestSlack) {
      bestSlack = minSlack;
      best = cand;
    }
  }

  // Garantie forte : la note ne doit JAMAIS se coller a la precedente (celle
  // qu'on jouera juste avant). Si c'est le cas, on l'ecarte le long de l'axe
  // qui les separe jusqu'a une distance lisible.
  const prev = active.length ? active[active.length - 1] : null;
  if (prev && !isSlide) {
    const need = rSelf + (NOTE_RADIUS[prev.type] || 0.14);
    let d = normDist(best, prev);
    if (d < need) {
      let vx = best.nx - prev.nx;
      let vy = (best.ny - prev.ny) * AY;
      if (Math.hypot(vx, vy) < 1e-4) {
        vx = Math.cos(i * 1.9);
        vy = Math.sin(i * 1.9);
      }
      const len = Math.hypot(vx, vy) || 1;
      best = {
        nx: clampField(prev.nx + (vx / len) * need),
        ny: clampField(prev.ny + (vy / len) * (need / AY)),
      };
    }
  }

  placed.push({ timeMs, type, nx: best.nx, ny: best.ny });
  return best;
}

function evFor(type, dir) {
  if (type === 'tap') return 'strike';
  if (type === 'double_tap') return 'guard';
  if (type === 'slide') {
    if (dir === 'up') return 'build';
    if (dir === 'down') return 'duck';
    return 'dash';
  }
  return 'strike';
}

// ---- Generation de la beatmap depuis la prise ----
let combo = 0;
let curPhase = -1;

const beatmap = source.map((entry, i) => {
  const timeMs = Math.round(entry.timeMs);
  const phase = PHASES.find((p) => timeMs >= p.startMs && timeMs < p.endMs);
  const phaseId = phase ? phase.id : curPhase;
  if (phase && phase.id !== curPhase) {
    curPhase = phase.id;
    combo = 0;
  }
  combo += 1;

  const type =
    entry.action === 'double_tap' ? 'double_tap' : entry.action === 'slide' ? 'slide' : 'tap';
  const dir = entry.direction;
  const isLast = i === source.length - 1;

  let visualEvent;
  if (isLast) {
    visualEvent = 'final_blow';
  } else if (type === 'slide' && DECOR_EVENTS[timeMs]) {
    // Slide intermediaire : il construit un element de decor.
    visualEvent = DECOR_EVENTS[timeMs];
  } else if (type === 'slide') {
    // Le slide qui ouvre une phase declenche son evenement narratif.
    visualEvent = PHASE_SLIDE_EVENT[phaseId] || evFor(type, dir);
  } else {
    visualEvent = evFor(type, dir);
  }

  const p = placeNote(i, timeMs, type);
  return {
    id: `n${i}`,
    timeMs,
    type,
    dir,
    visualEvent,
    combo,
    ...p,
  };
});

export const LEVEL_ONE_BEATMAP = beatmap;
export default LEVEL_ONE_BEATMAP;

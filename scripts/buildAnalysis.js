// Reunit la beatmap + une analyse complete dans UN seul fichier :
//   beatmap_analysis.json (a la racine du projet)
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src', 'data', 'recordedBeatmap.json');
const OUT = path.join(__dirname, '..', 'beatmap_analysis.json');

const beatmap = JSON.parse(fs.readFileSync(SRC, 'utf8')).sort((a, b) => a.timeMs - b.timeMs);

const first = beatmap[0]?.timeMs ?? 0;
const last = beatmap[beatmap.length - 1]?.timeMs ?? 0;

// Comptage par action
const byAction = {};
const slideDirs = {};
for (const n of beatmap) {
  byAction[n.action] = (byAction[n.action] || 0) + 1;
  if (n.action === 'slide') {
    const d = n.direction || 'unknown';
    slideDirs[d] = (slideDirs[d] || 0) + 1;
  }
}

// Intervalles entre inputs
const intervals = [];
for (let i = 1; i < beatmap.length; i++) intervals.push(beatmap[i].timeMs - beatmap[i - 1].timeMs);
const avgInterval = intervals.length ? Math.round(intervals.reduce((a, b) => a + b, 0) / intervals.length) : 0;
const minInterval = intervals.length ? Math.min(...intervals) : 0;
const maxInterval = intervals.length ? Math.max(...intervals) : 0;

// Densite par tranche de 10 s
const density = {};
for (const n of beatmap) {
  const bucket = Math.floor(n.timeMs / 10000) * 10; // debut de la tranche en s
  const key = `${bucket}-${bucket + 10}s`;
  density[key] = (density[key] || 0) + 1;
}

const report = {
  meta: {
    generatedAt: new Date().toISOString(),
    audioFile: 'assets/audio/exalted_bard_buff.mp3',
    source: 'src/data/recordedBeatmap.json (recupere depuis le terminal Metro)',
    warning:
      "Le debut 0 -> " + first + "ms n'a PAS ete capture (buffer terminal tronque). La prise commence a " + first + 'ms.',
    format: "{ timeMs, action } ou { timeMs, action:'slide', direction }",
  },
  stats: {
    totalInputs: beatmap.length,
    firstMs: first,
    lastMs: last,
    spanMs: last - first,
    spanReadable: msToClock(first) + ' -> ' + msToClock(last),
    byAction,
    slideDirections: slideDirs,
    avgIntervalMs: avgInterval,
    minIntervalMs: minInterval,
    maxIntervalMs: maxInterval,
    approxDensityPerSec: +(beatmap.length / ((last - first) / 1000)).toFixed(2),
  },
  densityPer10s: density,
  beatmap,
};

function msToClock(ms) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log('Ecrit :', OUT);
console.log('Total inputs :', beatmap.length, '| span :', report.stats.spanReadable);
console.log('Par action :', JSON.stringify(byAction), '| slides :', JSON.stringify(slideDirs));

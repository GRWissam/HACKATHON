// Extrait la beatmap exportee depuis la capture du terminal Metro (buffer),
// reconstruit un JSON valide (le debut ayant ete tronque par le terminal),
// et l'enregistre dans src/data/recordedBeatmap.json
const fs = require('fs');
const path = require('path');

const TERM = process.argv[2];
const OUT = path.join(__dirname, '..', 'src', 'data', 'recordedBeatmap.json');

const raw = fs.readFileSync(TERM, 'utf8');
const firstBrace = raw.indexOf('{');
const lastBracket = raw.lastIndexOf(']');
if (firstBrace === -1 || lastBracket === -1) {
  console.error('Aucun contenu JSON trouve dans le terminal.');
  process.exit(1);
}
const body = raw.slice(firstBrace, lastBracket + 1);
const json = '[\n' + body;

let data;
try {
  data = JSON.parse(json);
} catch (e) {
  console.error('JSON invalide apres reconstruction :', e.message);
  process.exit(1);
}

fs.writeFileSync(OUT, JSON.stringify(data, null, 2));
console.log(`OK: ${data.length} inputs -> ${OUT}`);
console.log(`Premier: ${data[0].timeMs}ms  Dernier: ${data[data.length - 1].timeMs}ms`);

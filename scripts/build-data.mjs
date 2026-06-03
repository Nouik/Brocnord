// scripts/build-data.mjs
// Prépare data/brocantes-nord.json à partir de l'export open data DATAtourisme.
//
// USAGE :
//   node scripts/build-data.mjs            -> tente de télécharger le CSV public et de filtrer
//   node scripts/build-data.mjs chemin.csv -> utilise un CSV déjà téléchargé
//
// Source : https://www.data.gouv.fr/datasets/donnees-touristiques-de-la-base-datatourisme
//   (Licence Ouverte / Open Licence). Le CSV national "plat" contient une colonne type/theme,
//   une ville, un code postal, une date de début/fin et des coordonnées lat/lon.
//
// On garde : événements de type brocante / vide-greniers / puces, dont le code postal
// commence par 59 (Nord), et on calcule une distance approx. au pôle le plus proche
// (Lille ou Dunkerque) à vol d'oiseau.

import fs from "node:fs";
import path from "node:path";

const LILLE = { lat: 50.6292, lon: 3.0573 };
const DUNK = { lat: 51.0344, lon: 2.3768 };
const RADIUS_KM = 30;

const TYPE_MAP = [
  { match: /vide[-\s]?grenier/i, type: "Vide-greniers" },
  { match: /puces|flea/i, type: "Marché aux puces" },
  { match: /brocante|brocabrac/i, type: "Brocante" },
];

function haversine(a, b) {
  const R = 6371, toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLon = toRad(b.lon - a.lon);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)));
}

// Parseur CSV minimal tolérant aux guillemets et virgules échappées
function parseCSV(text) {
  const rows = [];
  let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else {
      if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (c === "\r") {}
      else cur += c;
    }
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

function pick(headers, row, names) {
  for (const n of names) {
    const i = headers.findIndex((h) => h.toLowerCase().includes(n));
    if (i >= 0 && row[i]) return row[i].trim();
  }
  return "";
}

async function getCSV() {
  const arg = process.argv[2];
  if (arg && fs.existsSync(arg)) return fs.readFileSync(arg, "utf8");
  // Lien de téléchargement direct du CSV "plat" (peut évoluer ; sinon passez le fichier en argument)
  const url =
    "https://www.data.gouv.fr/datasets/donnees-touristiques-de-la-base-datatourisme/";
  throw new Error(
    "Aucun CSV fourni. Téléchargez le CSV 'flat' depuis " + url +
      " puis lancez : node scripts/build-data.mjs chemin/vers/fichier.csv"
  );
}

function transform(text) {
  const rows = parseCSV(text);
  const headers = rows.shift().map((h) => h.trim());
  const out = [];
  for (const row of rows) {
    const name = pick(headers, row, ["nom", "label", "name"]);
    const cp = pick(headers, row, ["postal", "cp"]);
    if (!cp.startsWith("59")) continue;
    const blob = (name + " " + pick(headers, row, ["theme", "type", "categ"])).toLowerCase();
    const t = TYPE_MAP.find((m) => m.match.test(blob));
    if (!t) continue;
    const lat = parseFloat(pick(headers, row, ["lat"]));
    const lon = parseFloat(pick(headers, row, ["lon", "lng"]));
    if (!isFinite(lat) || !isFinite(lon)) continue;
    const dL = haversine({ lat, lon }, LILLE);
    const dD = haversine({ lat, lon }, DUNK);
    const distance = Math.min(dL, dD);
    if (distance > RADIUS_KM) continue;
    const date = (pick(headers, row, ["debut", "start", "date"]) || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    out.push({
      name: name || "Brocante",
      city: pick(headers, row, ["commune", "ville", "city"]) || "—",
      hub: dL <= dD ? "Lille" : "Dunkerque",
      type: t.type,
      date,
      exhibitors: parseInt(pick(headers, row, ["exposant", "stand"]) || "0", 10) || 0,
      distance,
      lat, lon,
    });
  }
  return out;
}

const text = await getCSV();
const events = transform(text);
events.sort((a, b) => a.date.localeCompare(b.date));
fs.mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
fs.writeFileSync(
  path.join(process.cwd(), "data", "brocantes-nord.json"),
  JSON.stringify(events, null, 2)
);
console.log(`✓ ${events.length} brocantes du Nord écrites dans data/brocantes-nord.json`);

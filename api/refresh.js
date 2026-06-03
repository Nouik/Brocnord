// api/refresh.js — Tâche planifiée (CRON) lancée automatiquement par Vercel chaque jour.
// Télécharge l'export quotidien "événements" (FMA) de DATAtourisme via l'URL permanente
// data.gouv.fr, filtre les brocantes du Nord (rayon 30 km Lille/Dunkerque) et enregistre
// le résultat. Aucune action manuelle. Données : DATAtourisme — Licence Ouverte.

const PERMALINK =
  // >>> URL permanente data.gouv.fr de la ressource CSV "événements (FMA) - France". <<<
  // Récupère-la sur la page du jeu de données (bouton de téléchargement de la ressource
  // CSV "événements"), puis colle-la ici. Elle redirige toujours vers la dernière version.
  process.env.DATATOURISME_CSV_URL ||
  "https://www.data.gouv.fr/fr/datasets/r/REMPLACE_PAR_URL_RESSOURCE_FMA";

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
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)));
}
function parseCSV(text) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else { if (c === '"') q = true; else if (c === ",") { row.push(cur); cur = ""; } else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; } else if (c === "\r") {} else cur += c; }
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
function pick(headers, row, names) {
  for (const n of names) { const i = headers.findIndex((h) => h.toLowerCase().includes(n)); if (i >= 0 && row[i]) return row[i].trim(); }
  return "";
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
    const dL = haversine({ lat, lon }, LILLE), dD = haversine({ lat, lon }, DUNK);
    const distance = Math.min(dL, dD);
    if (distance > RADIUS_KM) continue;
    const date = (pick(headers, row, ["debut", "start", "date"]) || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    out.push({
      name: name || "Brocante",
      city: pick(headers, row, ["commune", "ville", "city"]) || "—",
      hub: dL <= dD ? "Lille" : "Dunkerque",
      type: t.type, date,
      exhibitors: parseInt(pick(headers, row, ["exposant", "stand"]) || "0", 10) || 0,
      distance, lat, lon,
    });
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  return out;
}

// Stockage : Vercel KV si configuré (persistant), sinon cache mémoire (repli).
async function store(events) {
  const payload = JSON.stringify({ events, at: Date.now() });
  try {
    const { kv } = await import("@vercel/kv");
    await kv.set("broc:data", payload);
    return "kv";
  } catch (e) {
    globalThis.__BROC_CACHE = { events, at: Date.now() };
    return "memory";
  }
}

export default async function handler(req, res) {
  try {
    const r = await fetch(PERMALINK, { redirect: "follow" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const text = await r.text();
    const events = transform(text);
    const where = await store(events);
    res.status(200).json({ ok: true, refreshed: events.length, storage: where, at: new Date().toISOString() });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
}

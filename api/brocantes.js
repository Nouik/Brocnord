// api/brocantes.js — Sert les brocantes à l'interface.
// Priorité des sources : 1) Vercel KV (rafraîchi chaque jour par le cron)
//                        2) cache mémoire   3) fichier de secours data/brocantes-nord.json
// + calcule "ce week-end" à la volée. Gère aussi le CORS.
// Données : DATAtourisme (data.gouv.fr) — Licence Ouverte / Open Licence.

import fs from "node:fs";
import path from "node:path";

function loadFallback() {
  try {
    const p = path.join(process.cwd(), "data", "brocantes-nord.json");
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch (e) { return []; }
}

async function getEvents() {
  // 1) Vercel KV (persistant)
  try {
    const { kv } = await import("@vercel/kv");
    const raw = await kv.get("broc:data");
    if (raw) {
      const obj = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (obj && Array.isArray(obj.events) && obj.events.length)
        return { events: obj.events, fresh: true, at: obj.at };
    }
  } catch (e) { /* KV non configuré : on continue */ }
  // 2) cache mémoire
  const c = globalThis.__BROC_CACHE;
  if (c && Array.isArray(c.events) && c.events.length)
    return { events: c.events, fresh: true, at: c.at };
  // 3) fichier de secours
  return { events: loadFallback(), fresh: false, at: null };
}

function weekendRange(ref = new Date()) {
  const d = new Date(ref); d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const sat = new Date(d); const toSat = day === 0 ? -1 : 6 - day;
  sat.setDate(d.getDate() + toSat); sat.setHours(0, 0, 0, 0);
  const sun = new Date(sat); sun.setDate(sat.getDate() + 1); sun.setHours(23, 59, 59, 999);
  return { start: sat, end: sun };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate");

  const { events, fresh, at } = await getEvents();
  const q = req.query || {};
  let list = events.slice();

  if (q.weekend === "1" || q.weekend === "true") {
    const { start, end } = weekendRange();
    list = list.filter((e) => { const dt = new Date(e.date + "T12:00:00"); return dt >= start && dt <= end; });
  }
  if (q.hub && q.hub !== "all") list = list.filter((e) => e.hub === q.hub);
  if (q.type && q.type !== "all") list = list.filter((e) => e.type === q.type);
  if (q.city && q.city !== "all") list = list.filter((e) => e.city === q.city);
  if (q.minExhibitors) list = list.filter((e) => e.exhibitors >= +q.minExhibitors);
  if (q.maxKm) list = list.filter((e) => e.distance <= +q.maxKm);
  if (q.from) list = list.filter((e) => e.date >= q.from);
  if (q.to) list = list.filter((e) => e.date <= q.to);

  list.sort((a, b) => a.date.localeCompare(b.date));

  res.status(200).json({
    count: list.length,
    updatedAutomatically: fresh,
    lastRefresh: at ? new Date(at).toISOString() : null,
    source: "DATAtourisme — Licence Ouverte / Open Licence",
    events: list,
  });
}

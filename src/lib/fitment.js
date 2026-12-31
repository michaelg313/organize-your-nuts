/**
 * fitment.js — everything the site knows about vehicles, derived from
 * fitment/vehicle-map.json and fitment/platforms.json. Nothing here is
 * hand-maintained: add a rule to vehicle-map.json and the dropdowns, the
 * URL slugs and the platform resolution all pick it up (ADR-001 §5 Phase 3).
 *
 * Used in two places with the same code:
 *   - at build time, in the .astro pages (server-rendered option lists)
 *   - in the browser, by src/scripts/kits-picker.js (the cascading picker)
 *
 * Validity of the data itself is the job of scripts/validate-fitment.mjs,
 * which runs before every build. This file assumes the data is valid.
 */

import vehicleMap from "../../fitment/vehicle-map.json";
import platformsDoc from "../../fitment/platforms.json";

/** @typedef {{make:string, model:string, year_start:number, year_end:number, engine:string, platform:string}} Rule */
/** @typedef {{year:string, make:string, model:string, engine:string}} Vehicle  — the four picker values, as they appear in the rules */

/** @type {Rule[]} */
export const rules = vehicleMap.rules;

/** @typedef {{handle:string, display_name:string, available:boolean, code?:string, year_start?:number, year_end?:number, tile_title?:string, tile_detail?:string, confirm_as?:string}} Platform */
/** @typedef {{code:string, displacement:string, generation:string, block:string, vin8:string|null, notes:string[]}} LsCode */

/** Every engine group in the repo, on sale or not. @type {Platform[]} */
export const platforms = platformsDoc.platforms;

/**
 * The groups that are on sale (`available: true` in platforms.json). Pages,
 * footer links, sitemap entries, counts and Shopify checks use THIS list, so
 * flipping one group's setting is all it takes to launch it (ADR-005).
 */
export const availablePlatforms = platforms.filter((p) => p.available === true);

export function findPlatform(handle) {
  return platforms.find((p) => p.handle === handle) ?? null;
}
export function isAvailable(handle) {
  return availablePlatforms.some((p) => p.handle === handle);
}

/** Display name for a platform handle, or the handle itself if unknown. */
export function platformName(handle) {
  return findPlatform(handle)?.display_name ?? handle;
}

// ---------- LS engines by RPO code (ADR-005) ---------------------------------

/** The seven RPO codes and their facts, in page order. @type {LsCode[]} */
export const lsCodes = platformsDoc.ls_codes;

export function lsCode(code) {
  return lsCodes.find((c) => c.code === code) ?? null;
}
/** The groups for one code, earliest first. */
export function groupsForCode(code) {
  return platforms.filter((p) => p.code === code).sort((a, b) => a.year_start - b.year_start);
}
/** "1999–2003", or "2004" for a single year. "" for groups without years. */
export function yearsLabel(p) {
  if (!p.year_start) return "";
  return p.year_start === p.year_end ? String(p.year_start) : `${p.year_start}–${p.year_end}`;
}

/**
 * The head bolts changed around 2004, so a 2004 engine can need either the
 * early or the late kit. For that year the shopper is asked about the bolts.
 */
export const BOLT_CHECK_YEAR = 2004;

/** The other half of a split code (lq4-early ↔ lq4-late), or null. */
export function siblingOf(p) {
  return p?.code ? groupsForCode(p.code).find((g) => g.handle !== p.handle) ?? null : null;
}
/** What the 10 large head bolts look like on this group: "longer" (8 longer) or "same". */
export function boltsOn(p) {
  return p.year_end < BOLT_CHECK_YEAR ? "longer" : "same";
}

/**
 * Which group to send a code + year to. 2004 goes to the late kit's page (which
 * asks about the head bolts), or to the early one if only that is on sale.
 */
export function groupForCodeYear(code, year) {
  const y = Number(year);
  const group = groupsForCode(code).find((g) => g.year_start <= y && y <= g.year_end) ?? null;
  if (group && y === BOLT_CHECK_YEAR && !group.available && siblingOf(group)?.available) return siblingOf(group);
  return group;
}

// ---------- URL slugs -------------------------------------------------------
// Query params carry slugs, not raw strings: ?make=chevrolet&model=silverado-1500&engine=5-3l-v8
// The slug is derived from the rule's exact text, and unslug() maps it back by
// slugging every known value — so the URL never has to be hand-decoded.

export function slug(text) {
  return String(text)
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")   // strip accents
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Find the exact known value whose slug matches, among a list of candidates. */
function unslug(value, candidates) {
  if (!value) return null;
  const s = slug(value);
  return candidates.find((c) => slug(c) === s) ?? null;
}

/**
 * Engine names gained an RPO code in ADR-005 ("5.3L V8" → "5.3L V8 (LM7)"). A
 * link or a saved vehicle from before that still works, as long as only one
 * engine on offer matches it.
 */
function unslugEngine(value, candidates) {
  const exact = unslug(value, candidates);
  if (exact || !value) return exact;
  const old = candidates.filter((c) => slug(c.replace(/\s*\([^)]*\)$/, "")) === slug(value));
  return old.length === 1 ? old[0] : null;
}

// ---------- the cascade ------------------------------------------------------
// The picker order follows the hi-fi: Make → Model → Year → Engine.
// Each step offers only what the rules cover for the choices made so far.

const uniqSorted = (arr) => [...new Set(arr)].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

export function makes() {
  return uniqSorted(rules.map((r) => r.make));
}

export function modelsFor(make) {
  return uniqSorted(rules.filter((r) => r.make === make).map((r) => r.model));
}

/** Years covered for a make/model — the union of every matching rule's range, newest first. */
export function yearsFor(make, model) {
  const years = new Set();
  for (const r of rules) {
    if (r.make !== make || r.model !== model) continue;
    for (let y = r.year_start; y <= r.year_end; y++) years.add(y);
  }
  return [...years].sort((a, b) => b - a).map(String);
}

export function enginesFor(make, model, year) {
  const y = Number(year);
  return uniqSorted(
    rules
      .filter((r) => r.make === make && r.model === model && r.year_start <= y && y <= r.year_end)
      .map((r) => r.engine),
  );
}

// ---------- resolution -------------------------------------------------------

/**
 * The single rule that matches a complete vehicle, or null if we don't cover it.
 * validate-fitment.mjs guarantees at most one platform can match.
 * @param {Partial<Vehicle>} v
 * @returns {Rule|null}
 */
export function resolve(v) {
  if (!v || !v.year || !v.make || !v.model || !v.engine) return null;
  const y = Number(v.year);
  return (
    rules.find(
      (r) => r.make === v.make && r.model === v.model && r.engine === v.engine && r.year_start <= y && y <= r.year_end,
    ) ?? null
  );
}

/**
 * Turn query-param slugs (any subset of year/make/model/engine) back into the
 * exact known strings, walking the cascade so an impossible combination
 * collapses to the longest valid prefix. Returns the canonical Vehicle with
 * nulls for anything missing or unknown.
 * @param {{year?:string|null, make?:string|null, model?:string|null, engine?:string|null}} q
 * @returns {{year:string|null, make:string|null, model:string|null, engine:string|null}}
 */
export function fromSlugs(q) {
  const make = unslug(q.make, makes());
  const model = make ? unslug(q.model, modelsFor(make)) : null;
  const year = model ? unslug(q.year, yearsFor(make, model)) : null;
  const engine = year ? unslugEngine(q.engine, enginesFor(make, model, year)) : null;
  return { year, make, model, engine };
}

/** Query string for a vehicle: ?year=…&make=…&model=…&engine=… (slugged). */
export function toQuery(v) {
  const p = new URLSearchParams();
  if (v.year) p.set("year", slug(v.year));
  if (v.make) p.set("make", slug(v.make));
  if (v.model) p.set("model", slug(v.model));
  if (v.engine) p.set("engine", slug(v.engine));
  const s = p.toString();
  return s ? `?${s}` : "";
}

/**
 * Where a covered vehicle goes: its kit page, or — when that kit isn't on sale
 * yet — its RPO code on /ls-engines, which says so. null if there is nowhere
 * to send it (a group without a code that is switched off).
 */
export function vehicleUrl(v, rule = resolve(v)) {
  if (!rule) return null;
  if (isAvailable(rule.platform)) return `/hardware-kits/${rule.platform}${toQuery(v)}`;
  const code = findPlatform(rule.platform)?.code;
  return code ? `/ls-engines${toQuery(v)}#${slug(code)}` : null;
}

/** Sentences to show for a vehicle that is easy to get wrong ("Is it a Z06?"). @returns {string[]} */
export function vehicleWarnings(v) {
  const y = Number(v?.year);
  return (vehicleMap.warnings ?? [])
    .filter((w) => w.engine === v?.engine && w.year_start <= y && y <= w.year_end &&
      (!w.make || w.make === v.make) && (!w.model || w.model === v.model))
    .map((w) => w.text);
}

/**
 * How many distinct vehicles (year + make + model + engine) the rules cover —
 * the honest number behind "vehicles covered" on Home and About (Phase 6).
 * Only vehicles whose kits are on sale count (ADR-005).
 */
export function vehicleCount() {
  const seen = new Set();
  for (const r of rules) {
    if (!isAvailable(r.platform)) continue;
    for (let y = r.year_start; y <= r.year_end; y++) seen.add(`${y}|${r.make}|${r.model}|${r.engine}`);
  }
  return seen.size;
}

/** The vehicles that lead to one group, as "Chevrolet Tahoe (2000–2003)" — for its page. */
export function vehiclesFor(handle) {
  const spans = new Map();
  for (const r of rules) {
    if (r.platform !== handle) continue;
    const key = `${r.make} ${r.model}`;
    const s = spans.get(key);
    spans.set(key, s ? { a: Math.min(s.a, r.year_start), b: Math.max(s.b, r.year_end) } : { a: r.year_start, b: r.year_end });
  }
  return [...spans].map(([name, s]) => `${name} (${s.a === s.b ? s.a : `${s.a}–${s.b}`})`);
}

/** "1997 Toyota Tacoma · 2.7L I4" — the chip text. */
export function describeVehicle(v) {
  return `${v.year} ${v.make} ${v.model} · ${v.engine}`;
}

#!/usr/bin/env node
/**
 * validate-fitment.mjs — checks fitment/vehicle-map.json against
 * fitment/platforms.json and fails loudly if anything is wrong.
 *
 * Run it with:  npm run validate-fitment
 *
 * What it checks (per ADR-001 §2.4 / §5 Phase 3):
 *   1. Every rule has every required field, and none are blank.
 *   2. Year ranges are real years and not inverted (start ≤ end).
 *   3. Every rule's platform is a known handle in platforms.json —
 *      with a plain-language hint when it's a near miss (stray space,
 *      wrong capitalisation, small typo).
 *   4. No two rules claim the same make/model/engine for overlapping
 *      years but point at DIFFERENT platforms.
 *
 *   5. (ADR-005) Every engine group has available: true or false; LS groups
 *      have a known RPO code and a year range that isn't backwards; no two
 *      groups claim the same code and year.
 *   6. (ADR-005) An LS vehicle rule stays inside its group's years, and its
 *      engine name ends with that group's code: "5.3L V8 (LM7)".
 *   7. (ADR-005) Every entry in "warnings" matches at least one vehicle rule.
 *
 * Warnings (printed, but do not fail the build) — per ADR-003 §5.1:
 *   8. A platform on sale that no rule points at. The picker can never land
 *      on that page. A warning, not a failure, because a platform may
 *      legitimately exist a day before its rules do. LS groups are skipped:
 *      shoppers reach them by RPO code on /ls-engines.
 *   9. Two engine names that differ only in capitalisation or spacing
 *      ("5.3L V8" vs "5.3l v8"). They would show up as two options in the
 *      Engine dropdown.
 *
 * Error messages are written for a person, not a stack trace. The script
 * exits with code 1 if anything fails, which is what makes the CI check red.
 *
 * This script needs no network and no token, so it runs on every pull request.
 * The live cross-check against Shopify (every group on sale exists there and
 * has at least one kit) happens at BUILD time instead,
 * in src/lib/shopify.js — it needs the Storefront API token, which only the
 * build environment has. `npm run build` runs this script first, then that.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAP_FILE = "fitment/vehicle-map.json";
const PLATFORMS_FILE = "fitment/platforms.json";

const problems = [];
const warnings = [];

// ---------- helpers ----------------------------------------------------

function loadJson(relPath) {
  let text;
  try {
    text = readFileSync(join(root, relPath), "utf8");
  } catch {
    console.error(`✗ Can't find ${relPath}. It should be in the project, next to this script's folder.`);
    process.exit(1);
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    console.error(`✗ ${relPath} isn't valid JSON, so nothing else could be checked.`);
    console.error(`  The JSON reader said: "${e.message}"`);
    console.error(`  Usual causes: a missing or extra comma, a missing quote, or a stray bracket.`);
    process.exit(1);
  }
}

/** small edit-distance for "did you mean" hints */
function editDistance(a, b) {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      m[i][j] = Math.min(
        m[i - 1][j] + 1,
        m[i][j - 1] + 1,
        m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
  return m[a.length][b.length];
}

/** one-line human description of a rule, so problems are findable */
function describe(rule, n) {
  const bits = [rule.make, rule.model].filter((v) => typeof v === "string" && v.trim());
  const yrs =
    rule.year_start != null || rule.year_end != null
      ? ` ${rule.year_start ?? "?"}–${rule.year_end ?? "?"}`
      : "";
  const eng = typeof rule.engine === "string" && rule.engine.trim() ? `, ${rule.engine.trim()}` : "";
  const what = bits.length ? `${bits.join(" ")}${yrs}${eng}` : "unidentifiable rule";
  return `rule ${n} (${what})`;
}

function explainUnknownPlatform(value, handles) {
  if (value !== value.trim()) {
    const which = value !== value.trimStart() && value !== value.trimEnd()
      ? "leading and trailing spaces"
      : value !== value.trimEnd() ? "a trailing space" : "a leading space";
    if (handles.includes(value.trim()))
      return `unknown platform '${value}' — note ${which}. Remove the space and it will match '${value.trim()}'.`;
    return `unknown platform '${value}' — it has ${which}, and even trimmed it doesn't match any known platform.`;
  }
  const lower = value.toLowerCase();
  const caseHit = handles.find((h) => h.toLowerCase() === lower);
  if (caseHit)
    return `unknown platform '${value}' — capitalisation doesn't match. Platform handles are exact; use '${caseHit}'.`;
  let best = null, bestD = Infinity;
  for (const h of handles) {
    const d = editDistance(lower, h.toLowerCase());
    if (d < bestD) { bestD = d; best = h; }
  }
  if (best && bestD <= 2)
    return `unknown platform '${value}' — did you mean '${best}'? (Known platforms are listed in ${PLATFORMS_FILE}.)`;
  return `unknown platform '${value}'. It isn't in ${PLATFORMS_FILE} — add it there (and in Shopify, once platforms live there) or fix the rule.`;
}

// ---------- load -------------------------------------------------------

const platformsDoc = loadJson(PLATFORMS_FILE);
const mapDoc = loadJson(MAP_FILE);

const platformList = Array.isArray(platformsDoc.platforms) ? platformsDoc.platforms : null;
if (!platformList) {
  console.error(`✗ ${PLATFORMS_FILE} should contain a "platforms" list, but doesn't. Nothing could be checked.`);
  process.exit(1);
}
const handles = [];
platformList.forEach((p, i) => {
  if (!p || typeof p.handle !== "string" || !p.handle.trim()) {
    problems.push(`${PLATFORMS_FILE}, entry ${i + 1}: every platform needs a non-blank "handle".`);
  } else if (p.handle !== p.handle.trim()) {
    problems.push(`${PLATFORMS_FILE}, entry ${i + 1}: handle '${p.handle}' has stray spaces around it.`);
  } else if (handles.includes(p.handle)) {
    problems.push(`${PLATFORMS_FILE}, entry ${i + 1}: handle '${p.handle}' is listed twice.`);
  } else {
    handles.push(p.handle);
  }
});

// ---------- engine groups (ADR-005) -----------------------------------

const lsCodes = Array.isArray(platformsDoc.ls_codes) ? platformsDoc.ls_codes : [];
const knownCodes = lsCodes.map((c) => c?.code);
const span = (a, b) => (a === b ? `${a}` : `${a}–${b}`);
const groups = platformList.filter((p) => p && typeof p.handle === "string" && p.handle.trim());
const lsGroups = []; // LS groups whose years are usable

for (const p of groups) {
  const who = `${PLATFORMS_FILE}, group '${p.handle}'`;
  if (typeof p.display_name !== "string" || !p.display_name.trim())
    problems.push(`${who}: the "display_name" is missing or blank.`);
  if (typeof p.available !== "boolean")
    problems.push(`${who}: "available" must be true (on sale) or false (not yet), without quotes.`);

  const hasLsDetails = "code" in p || "year_start" in p || "year_end" in p;
  if (!hasLsDetails) {
    if (typeof p.confirm_as !== "string" || !p.confirm_as.trim())
      problems.push(`${who}: a group with no RPO code needs "confirm_as", the words that finish "My engine is …".`);
    if (typeof p.tile_title !== "string" || !p.tile_title.trim())
      problems.push(`${who}: a group with no RPO code needs "tile_title", the name on its engine tile.`);
    continue;
  }
  if (!knownCodes.includes(p.code))
    problems.push(`${who}: the RPO code '${p.code ?? "(missing)"}' isn't in the "ls_codes" list in the same file (${knownCodes.join(", ")}).`);
  const bad = ["year_start", "year_end"].filter((f) => !Number.isInteger(p[f]) || p[f] < 1900 || p[f] > 2100);
  if (bad.length) {
    problems.push(`${who}: ${bad.map((f) => `"${f}"`).join(" and ")} should be a plain year like 1999 (no quotes).`);
  } else if (p.year_start > p.year_end) {
    problems.push(`${who}: the year range is backwards — it starts in ${p.year_start} but ends in ${p.year_end}. Swap them.`);
  } else {
    lsGroups.push(p);
  }
}
lsGroups.forEach((a, i) => {
  for (const b of lsGroups.slice(i + 1)) {
    const from = Math.max(a.year_start, b.year_start), to = Math.min(a.year_end, b.year_end);
    if (a.code === b.code && from <= to)
      problems.push(
        `${PLATFORMS_FILE}: groups '${a.handle}' and '${b.handle}' both claim the ${a.code} for ${span(from, to)}. ` +
        `A shopper with that engine would have two different kits — change one of the year ranges.`,
      );
  }
});
for (const c of knownCodes) {
  if (!groups.some((p) => p.code === c))
    problems.push(`${PLATFORMS_FILE}: RPO code '${c}' is in "ls_codes" but no group uses it, so /ls-engines would list it with no kit.`);
}

const rules = Array.isArray(mapDoc.rules) ? mapDoc.rules : null;
if (!rules) {
  console.error(`✗ ${MAP_FILE} should contain a "rules" list, but doesn't. Nothing could be checked.`);
  process.exit(1);
}

// ---------- per-rule checks -------------------------------------------

const REQUIRED_TEXT = ["make", "model", "engine", "platform"];
const REQUIRED_YEAR = ["year_start", "year_end"];
const YEAR_MIN = 1900, YEAR_MAX = 2100;

rules.forEach((rule, i) => {
  const n = i + 1;
  const who = describe(rule, n);

  if (typeof rule !== "object" || rule === null || Array.isArray(rule)) {
    problems.push(`rule ${n}: this entry isn't a rule object at all — check the JSON around it.`);
    return;
  }

  for (const f of REQUIRED_TEXT) {
    if (!(f in rule)) problems.push(`${who}: the "${f}" field is missing.`);
    else if (typeof rule[f] !== "string" || !rule[f].trim())
      problems.push(`${who}: the "${f}" field is blank — every rule needs it.`);
  }
  for (const f of REQUIRED_YEAR) {
    if (!(f in rule)) problems.push(`${who}: the "${f}" field is missing.`);
    else if (typeof rule[f] !== "number" || !Number.isInteger(rule[f]))
      problems.push(`${who}: "${f}" should be a plain year like 1999, not "${rule[f]}". (No quotes around numbers.)`);
    else if (rule[f] < YEAR_MIN || rule[f] > YEAR_MAX)
      problems.push(`${who}: "${f}" is ${rule[f]}, which isn't a plausible model year (${YEAR_MIN}–${YEAR_MAX}).`);
  }
  if (
    Number.isInteger(rule.year_start) && Number.isInteger(rule.year_end) &&
    rule.year_start > rule.year_end
  ) {
    problems.push(`${who}: the year range is backwards — it starts in ${rule.year_start} but ends in ${rule.year_end}. Swap them.`);
  }

  if (typeof rule.platform === "string" && rule.platform.trim() && handles.length &&
      !handles.includes(rule.platform)) {
    problems.push(`${who}: ${explainUnknownPlatform(rule.platform, handles)}`);
  }

  // LS rules (ADR-005): inside the group's years, and the engine name carries the group's code.
  const group = lsGroups.find((g) => g.handle === rule.platform);
  if (group) {
    if (Number.isInteger(rule.year_start) && Number.isInteger(rule.year_end) &&
        (rule.year_start < group.year_start || rule.year_end > group.year_end)) {
      problems.push(
        `${who}: its years fall outside '${group.handle}', which covers ${span(group.year_start, group.year_end)}. ` +
        `Shorten the rule, or point the other years at the right group.`,
      );
    }
    if (typeof rule.engine === "string" && !rule.engine.endsWith(`(${group.code})`)) {
      problems.push(`${who}: it points at '${group.handle}', so its engine name must end with "(${group.code})", like "5.3L V8 (LM7)".`);
    }
  }
});

// ---------- shopper warnings (ADR-005) --------------------------------

(Array.isArray(mapDoc.warnings) ? mapDoc.warnings : []).forEach((w, i) => {
  const who = `warning ${i + 1} at the end of ${MAP_FILE}`;
  if (!w || typeof w.text !== "string" || !w.text.trim()) problems.push(`${who}: the "text" is missing or blank.`);
  else if (!rules.some((r) => r && r.engine === w.engine && r.year_start <= w.year_end && w.year_start <= r.year_end &&
      (!w.make || w.make === r.make) && (!w.model || w.model === r.model)))
    problems.push(`${who} doesn't match any vehicle rule, so nobody would ever see it. Check its make, model, engine and years.`);
});

// ---------- collision check -------------------------------------------

const norm = (s) => (typeof s === "string" ? s.trim().toLowerCase() : "");
for (let i = 0; i < rules.length; i++) {
  for (let j = i + 1; j < rules.length; j++) {
    const a = rules[i], b = rules[j];
    if (norm(a.make) && norm(a.make) === norm(b.make) &&
        norm(a.model) === norm(b.model) &&
        norm(a.engine) === norm(b.engine) &&
        Number.isInteger(a.year_start) && Number.isInteger(a.year_end) &&
        Number.isInteger(b.year_start) && Number.isInteger(b.year_end) &&
        a.year_start <= b.year_end && b.year_start <= a.year_end) {
      const overlapFrom = Math.max(a.year_start, b.year_start);
      const overlapTo = Math.min(a.year_end, b.year_end);
      const span = overlapFrom === overlapTo ? `${overlapFrom}` : `${overlapFrom}–${overlapTo}`;
      if (norm(a.platform) !== norm(b.platform)) {
        problems.push(
          `${describe(a, i + 1)} and ${describe(b, j + 1)} both claim ${span} for the same ` +
          `vehicle and engine but point at different platforms ('${a.platform}' vs '${b.platform}'). ` +
          `One of them is wrong — a customer in ${span} would get two different answers.`,
        );
      } else {
        warnings.push(
          `${describe(a, i + 1)} and ${describe(b, j + 1)} overlap in ${span} with the same platform — ` +
          `not fatal, but one of them is probably redundant.`,
        );
      }
    }
  }
}

// ---------- unreachable platforms (ADR-003 §5.1) ----------------------

const used = new Set(rules.map((r) => (typeof r.platform === "string" ? r.platform : "")));
for (const h of handles) {
  const p = groups.find((g) => g.handle === h);
  if (!used.has(h) && p?.available && !p.code) {
    warnings.push(
      `platform '${h}' is in ${PLATFORMS_FILE} but no rule in ${MAP_FILE} points at it — ` +
      `no vehicle in the picker can reach its page. Fine if its rules are still being written; otherwise add one.`,
    );
  }
}

// ---------- engine names that differ only by spelling -----------------

const engineSpellings = new Map(); // normalised → Set of raw spellings
for (const r of rules) {
  if (typeof r.engine !== "string" || !r.engine.trim()) continue;
  const key = norm(r.engine).replace(/\s+/g, " ");
  if (!engineSpellings.has(key)) engineSpellings.set(key, new Set());
  engineSpellings.get(key).add(r.engine);
}
for (const spellings of engineSpellings.values()) {
  if (spellings.size > 1) {
    const list = [...spellings].map((s) => `'${s}'`).join(", ");
    warnings.push(
      `these engine names are the same engine spelled differently: ${list}. ` +
      `They would appear as separate choices in the Engine dropdown — pick one spelling and use it everywhere.`,
    );
  }
}

// ---------- report -----------------------------------------------------

for (const w of warnings) console.warn(`⚠ ${w}`);
if (problems.length) {
  console.error(`\n✗ Fitment data: ${problems.length} problem${problems.length === 1 ? "" : "s"} found:\n`);
  for (const p of problems) console.error(`  • ${p}`);
  console.error(`\nFix the entries above and run "npm run validate-fitment" again.`);
  process.exit(1);
}
const tail = warnings.length
  ? `no problems, but ${warnings.length} warning${warnings.length === 1 ? "" : "s"} above worth a look.`
  : "no problems found.";
console.log(`✓ ${MAP_FILE} — ${rules.length} rule${rules.length === 1 ? "" : "s"} checked against ${handles.length} engine groups (${groups.filter((p) => p.available).length} on sale), ${tail}`);

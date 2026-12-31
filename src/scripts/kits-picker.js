/**
 * kits-picker.js — the browser half of the vehicle picker.
 *
 * Rules it follows (ADR-001 §5 Phase 4):
 *   - The URL is the source of truth: ?year=&make=&model=&engine= (slugs).
 *   - localStorage is convenience only: it re-fills the form on a return visit
 *     and is never trusted over the URL.
 *   - A complete vehicle always lands on ITS platform's page. If the URL's
 *     vehicle belongs to a different platform than the page, we go there. If
 *     that kit isn't on sale yet, it goes to the engine's code on /ls-engines,
 *     which says so (vehicleUrl() in fitment.js, ADR-005).
 *   - `engine-year` in the URL means the shopper came by engine, not vehicle.
 *     A saved vehicle must not take over then: it could skip the 2004 check.
 *   - A URL vehicle that no rule covers shows the "not covered yet" notice; the
 *     page still shows its platform's kits, honestly labelled for the platform.
 *
 * The same picker markup is used on /hardware-kits (no platform) and on every
 * /hardware-kits/<platform> page; `data-platform` on the form tells us which.
 *
 * Home's Quick Vehicle Entry (Phase 6) runs this same script, so a vehicle
 * chosen on Home resolves exactly as it does here. Home's form has no platform,
 * no "your vehicle" chip and no "Change vehicle" link: choosing a vehicle
 * always goes to its platform's page, and a saved vehicle only re-fills it.
 *
 * Cart hand-off (Phase 5): while the page shows "your vehicle", the form carries
 * it as `data-vehicle` (JSON) and announces changes with an "oyn:vehicle" event.
 * src/scripts/fit-panel.js reads that at click time — so a kit only ever goes in the cart with the vehicle the page claims
 * it fits, and never with one it doesn't.
 */
import { fromSlugs, resolve, modelsFor, yearsFor, enginesFor, describeVehicle, vehicleUrl, vehicleWarnings } from "../lib/fitment.js";

const STORAGE_KEY = "oyn.vehicle";
const ORDER = ["make", "model", "year", "engine"];

const form = document.querySelector("[data-picker]");
if (form) init(form);

function init(form) {
  const pagePlatform = form.dataset.platform || null;
  const sel = Object.fromEntries(ORDER.map((k) => [k, form.querySelector(`[data-sel="${k}"]`)]));
  const submit = form.querySelector("[data-submit]");
  const chip = form.querySelector("[data-chip]");
  const chipText = form.querySelector("[data-chip-text]");
  const chipEmpty = form.querySelector("[data-chip-empty]");
  const change = form.querySelector("[data-change]");
  const notice = document.querySelector("[data-not-covered]");
  const noticeText = document.querySelector("[data-not-covered-text]");
  const headingPlatform = document.querySelector("[data-heading-platform]");
  const headingVehicle = document.querySelector("[data-heading-vehicle]");
  const headingModel = document.querySelector("[data-vehicle-model]");
  const warning = document.querySelector("[data-vehicle-warning]");
  const warningText = document.querySelector("[data-vehicle-warning-text]");
  const announce = () => document.dispatchEvent(new CustomEvent("oyn:vehicle"));

  // ---- form helpers -------------------------------------------------------

  const current = () => ({ make: sel.make.value, model: sel.model.value, year: sel.year.value, engine: sel.engine.value });

  function fill(select, options, placeholder, value = "") {
    select.innerHTML = "";
    select.append(new Option(placeholder, ""));
    for (const o of options) select.append(new Option(o, o));
    select.value = options.includes(value) ? value : "";
    select.disabled = options.length === 0;
  }

  /** Rebuild every select downstream of `changed`, keeping values that are still valid. */
  function cascade(changed, keep = {}) {
    const v = { ...current(), ...keep };
    const from = ORDER.indexOf(changed);
    if (from < 1) fill(sel.model, v.make ? modelsFor(v.make) : [], "Select model", v.model);
    v.model = sel.model.value;
    if (from < 2) fill(sel.year, v.model ? yearsFor(v.make, v.model) : [], "Select year", v.year);
    v.year = sel.year.value;
    if (from < 3) fill(sel.engine, v.year ? enginesFor(v.make, v.model, v.year) : [], "Select engine", v.engine);
    updateSubmit();
  }

  function setForm(v) {
    sel.make.value = v.make ?? "";
    cascade("make", { model: v.model ?? "", year: v.year ?? "", engine: v.engine ?? "" });
  }

  function updateSubmit() {
    submit.disabled = !resolve(current());
    if (warning) {   // "Is it a Z06?" — shown as soon as the choices match
      const lines = vehicleWarnings(current());
      warningText.textContent = lines.join(" ");
      warning.hidden = lines.length === 0;
    }
  }

  // ---- what the page shows for the chosen vehicle --------------------------

  function showVehicle(v) {
    chipText.textContent = describeVehicle(v);
    chip.hidden = false;
    chipEmpty.hidden = true;
    change.hidden = false;
    form.dataset.vehicle = JSON.stringify({ year: v.year, make: v.make, model: v.model, engine: v.engine });
    announce();
    if (headingVehicle && headingPlatform && headingModel) {
      headingModel.textContent = v.model;
      headingVehicle.hidden = false;
      headingPlatform.hidden = true;
    }
  }

  function clearVehicle() {
    chip.hidden = true;
    chipEmpty.hidden = false;
    change.hidden = true;
    delete form.dataset.vehicle;
    announce();
    if (headingVehicle && headingPlatform) {
      headingVehicle.hidden = true;
      headingPlatform.hidden = false;
    }
    if (notice) notice.hidden = true;
  }

  function showNotCovered(text) {
    if (!notice) return;
    noticeText.textContent = text;
    notice.hidden = false;
  }

  // ---- localStorage: convenience only --------------------------------------

  function save(v) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(v)); } catch {}
  }
  function load() {
    try {
      // Through fromSlugs so a vehicle saved before an engine was renamed still
      // matches; anything stale or no longer covered is ignored.
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
      const v = saved && typeof saved === "object" ? fromSlugs(saved) : null;
      return resolve(v) ? v : null;
    } catch { return null; }
  }
  function forget() {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
  }

  // ---- wiring ---------------------------------------------------------------

  for (const k of ORDER) sel[k].addEventListener("change", () => cascade(k));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = current();
    const rule = resolve(v);
    if (!rule) return;
    save(v);
    const url = vehicleUrl(v, rule);
    if (!url) return showNotCovered(describeVehicle(v));
    if (rule.platform === pagePlatform) {
      history.replaceState(null, "", url);   // same page: no reload needed, the kits don't change
      if (notice) notice.hidden = true;
      showVehicle(v);
      (document.querySelector("[data-fit-panel]") ?? form).scrollIntoView({ block: "start" });
    } else {
      location.assign(url);
    }
  });

  change?.addEventListener("click", (e) => {   // Home's form has no "Change vehicle" link
    e.preventDefault();
    forget();
    setForm({});
    clearVehicle();
    history.replaceState(null, "", location.pathname);
  });

  // ---- on load: URL first, then the saved vehicle ----------------------------

  const params = new URLSearchParams(location.search);
  const raw = Object.fromEntries(["year", "make", "model", "engine"].map((k) => [k, params.get(k)]));
  const hasParams = Object.values(raw).some(Boolean);

  if (hasParams) {
    const v = fromSlugs(raw);
    const rule = resolve(v);
    const url = vehicleUrl(v, rule);
    if (url) {
      if (rule.platform !== pagePlatform) {
        location.replace(url);
        return;
      }
      setForm(v);
      showVehicle(v);
      save(v);
    } else {
      // The URL names a vehicle we have no rule for. Fill in whatever prefix IS
      // known so the shopper can finish the pick, and say plainly what happened.
      setForm(v);
      const words = ["year", "make", "model", "engine"].map((k) => v[k] ?? raw[k]).filter(Boolean).join(" ");
      showNotCovered(words || "that vehicle");
    }
  } else {
    const saved = load();
    if (saved) {
      setForm(saved);
      // Only claim "your vehicle" when the saved one really belongs to this page.
      if (pagePlatform && !params.has("engine-year") && resolve(saved).platform === pagePlatform) showVehicle(saved);
    }
  }
  updateSubmit();
}

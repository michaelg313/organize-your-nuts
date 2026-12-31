/**
 * fit-panel.js — "Confirm your engine" on a kit page (ADR-004 §3, ADR-005).
 *
 * A kit goes in the cart one of two ways, and this file is the only place that
 * decides whether it may:
 *   - by vehicle: kits-picker.js is showing "your vehicle" for this page
 *   - by engine: the shopper ticked the confirmation
 *
 * The 2004 question. The LS head bolts changed around 2004, so for ANY 2004 LS
 * engine — by vehicle or by engine — the shopper is asked what the bolts look
 * like. The answer either matches this page's kit, sends them to the other kit
 * for the same code, or (not sure) sends them to the contact page. A page whose
 * years include 2004 asks for the year first, so the question can't be missed.
 *
 * Nothing here is saved: a reload starts again, except what the URL carries
 * from /ls-engines or the other kit's page (?engine-year=2004&head-bolts=longer).
 * The tick itself is never carried.
 */
import { BOLT_CHECK_YEAR, boltsOn, describeVehicle, findPlatform, resolve, siblingOf, vehicleWarnings, yearsLabel } from "../lib/fitment.js";
import { engineAttributes, vehicleAttributes } from "../lib/order-attributes.js";

const panel = document.querySelector("[data-fit-panel]");
const picker = document.querySelector("[data-picker]");
const group = panel ? findPlatform(panel.dataset.platform) : null;
const $ = (name) => panel?.querySelector(`[data-fit-${name}]`);

const RANGE = "range";   // the year choice "not sure of the exact year"
const el = panel && {
  heading: $("heading"), needed: $("needed"), neededText: $("needed-text"),
  vehicle: $("vehicle"), vehicleText: $("vehicle-text"), change: $("change"),
  warning: $("warning"), warningText: $("warning-text"),
  engine: $("engine"), year: $("year"),
  bolts: $("bolts"), other: $("bolts-other"), unsure: $("bolts-unsure"),
  confirm: $("confirm"), tick: $("tick"), confirmText: $("confirm-text"),
};

// ---------- what the shopper has said so far ------------------------------------

/** The vehicle the page is showing — only if it really resolves to this page's group. */
function vehicle() {
  try {
    const v = JSON.parse(picker?.dataset.vehicle ?? "null");
    return v && resolve(v)?.platform === group?.handle ? v : null;
  } catch {
    return null;
  }
}

const chosenYear = () => el.year?.value ?? "";
const boltAnswer = () => el.bolts?.querySelector("input:checked")?.value ?? null;

/** Could this engine be a 2004? Then the head bolts decide which kit it needs. */
function needsBoltCheck(v = vehicle()) {
  if (!siblingOf(group)) return false;
  if (v) return Number(v.year) === BOLT_CHECK_YEAR;
  if (chosenYear() === RANGE) return group.year_start <= BOLT_CHECK_YEAR && BOLT_CHECK_YEAR <= group.year_end;
  return Number(chosenYear()) === BOLT_CHECK_YEAR;
}

/** null when nothing is missing; otherwise the sentence that says what is. */
function missing() {
  const v = vehicle();
  if (!v && el.year && !chosenYear()) return "Choose the year of the vehicle your engine came from, or look up your vehicle.";
  if (needsBoltCheck(v)) {
    const answer = boltAnswer();
    if (!answer) return "Check the head bolts first — a 2004 engine can need either of two kits.";
    if (answer === "unsure") return "We need to know which head bolts you have before you order. Contact us and we’ll help.";
    if (answer !== boltsOn(group)) return "This kit has the wrong head bolts for your engine. Use the other kit for the same code.";
  }
  if (!v && !el.tick.checked) return "Confirm your engine first, or look up your vehicle. We note it on your order.";
  return null;
}

// ---------- used by add-to-cart.js -------------------------------------------------

/** The order details for a kit, or null if it may not go in the cart yet. */
export function kitAttributes() {
  if (!group || missing()) return null;
  const v = vehicle();
  const bolts = needsBoltCheck(v) ? boltAnswer() : null;
  if (v) return vehicleAttributes(v, group.handle, bolts);
  const year = chosenYear();
  return engineAttributes(group.handle, year && year !== RANGE ? year : null, bolts);
}

/** "Add to cart" was pressed too early: go to the panel and say what's needed. */
export function askForFitment(title) {
  if (!panel) {
    // A kit button on a page with no panel: a page-building mistake, not a shopper one.
    console.error(`[cart] "${title}" needs a vehicle or a confirmed engine, but this page has no panel for that. If it's a storage product, its button is missing data-storage.`);
    return;
  }
  el.neededText.textContent = missing() ?? "";
  el.needed.hidden = false;
  panel.scrollIntoView({ behavior: "smooth", block: "start" });
  const next = [el.year?.value === "" ? el.year : null, el.bolts?.querySelector("input"), el.tick].find((n) => n && n.offsetParent !== null);
  next?.focus({ preventScroll: true });
}

// ---------- showing it ------------------------------------------------------------------

function render() {
  const v = vehicle();
  el.needed.hidden = true;
  el.heading.textContent = v ? "Your vehicle" : "Confirm your engine";
  el.vehicle.hidden = !v;
  if (v) el.vehicleText.textContent = describeVehicle(v);
  el.engine.hidden = Boolean(v) || !el.year;

  const lines = vehicleWarnings(v);
  el.warning.hidden = lines.length === 0;
  el.warningText.textContent = lines.join(" ");

  const check = needsBoltCheck(v);
  const answer = boltAnswer();
  const right = !check || answer === boltsOn(group);
  if (el.bolts) {
    el.bolts.hidden = !check;
    el.other.hidden = !check || !answer || answer === "unsure" || right;
    el.unsure.hidden = !check || answer !== "unsure";
    // "Not sure of the year" must not arrive at the other kit as a definite 2004.
    const link = el.other.querySelector("[data-fit-other-link]");
    if (link) link.search = !v && chosenYear() === RANGE ? "" : link.dataset.search;
  }

  el.confirm.hidden = Boolean(v) || !right || Boolean(el.year && !chosenYear());
  if (group.code) {
    const year = chosenYear() === RANGE ? yearsLabel(group) : chosenYear();
    const bolts = !check ? "" : answer === "longer" ? ", and 8 of the 10 large head bolts are longer" : ", and its 10 large head bolts are all the same length";
    el.confirmText.textContent = `My engine is an ${group.code} from a ${year} vehicle${bolts}.`;
  }
}

/** The answer changed, so an earlier tick was for a different sentence. */
function changed() {
  el.tick.checked = false;
  render();
}

function reset() {
  el.tick.checked = false;
  const params = new URLSearchParams(location.search);
  if (el.year) {
    const asked = params.get("engine-year");
    const known = [...el.year.options].some((o) => o.value === asked);
    el.year.value = known ? asked : el.year.dataset.default;
  }
  for (const r of el.bolts?.querySelectorAll("input") ?? []) r.checked = r.value === params.get("head-bolts");
  render();
}

if (group) {
  reset();
  el.year?.addEventListener("change", () => {
    for (const r of el.bolts?.querySelectorAll("input") ?? []) r.checked = false;
    changed();
  });
  el.bolts?.addEventListener("change", changed);
  el.tick.addEventListener("change", () => { el.needed.hidden = true; });
  el.change.addEventListener("click", (e) => {
    e.preventDefault();
    picker?.querySelector("[data-change]")?.click();
  });
  document.addEventListener("oyn:vehicle", () => {
    // The question is about one engine; a different vehicle needs its own answer.
    for (const r of el.bolts?.querySelectorAll("input") ?? []) r.checked = false;
    changed();
  });
  // Back button: some browsers bring the page back exactly as it was, tick included.
  window.addEventListener("pageshow", (e) => { if (e.persisted) reset(); });
}

/**
 * ls-engines.js — the browser half of /ls-engines (ADR-005).
 *
 * 1. The chooser: RPO code, then year, then the matching kit page with the year
 *    in the URL (?engine-year=2002). A code in the address (#lq4) is preselected.
 *    2004 goes to the kit page like any other year; the head-bolt question is
 *    asked there, right before "Add to cart" (fit-panel.js).
 * 2. A shopper sent here by the vehicle lookup (?year=&make=&model=&engine=#lm7)
 *    because that kit isn't on sale yet: say so, inside that code's card. If the
 *    kit has gone on sale since the link was made, go straight to it.
 */
import { fromSlugs, resolve, vehicleUrl, vehicleWarnings, describeVehicle, findPlatform, groupForCodeYear, groupsForCode, isAvailable, lsCodes, slug } from "../lib/fitment.js";

const form = document.querySelector("[data-ls-chooser]");
if (form) init();

function init() {
  const code = form.querySelector("[data-ls-code]");
  const year = form.querySelector("[data-ls-year]");
  const go = form.querySelector("[data-ls-go]");
  const result = form.querySelector("[data-ls-result]");
  const resultText = form.querySelector("[data-ls-result-text]");

  function setCode(value, y = "") {
    code.value = value;
    const years = [];
    for (const g of groupsForCode(value)) for (let n = g.year_start; n <= g.year_end; n++) years.push(String(n));
    year.replaceChildren(new Option("Select year", ""), ...years.map((n) => new Option(n, n)));
    year.value = years.includes(String(y)) ? String(y) : "";
    year.disabled = years.length === 0;
    update();
  }
  function update() {
    go.disabled = !(code.value && year.value);
    result.hidden = true;
  }
  function fromHash() {
    const hit = lsCodes.find((c) => slug(c.code) === location.hash.slice(1).toLowerCase());
    if (hit && hit.code !== code.value) setCode(hit.code);
  }

  code.addEventListener("change", () => setCode(code.value));
  year.addEventListener("change", update);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const group = groupForCodeYear(code.value, year.value);
    if (!group) return;
    if (group.available) return location.assign(`/hardware-kits/${group.handle}?engine-year=${year.value}`);
    resultText.textContent = `The ${group.display_name} kit isn’t available yet.`;
    result.hidden = false;
  });
  window.addEventListener("hashchange", fromHash);
  form.hidden = false;
  fromHash();

  // ---- sent here by the vehicle lookup, or by an old link ---------------------

  const params = new URLSearchParams(location.search);
  const raw = Object.fromEntries(["year", "make", "model", "engine"].map((k) => [k, params.get(k)]));
  if (!Object.values(raw).some(Boolean)) return;

  const box = document.querySelector("[data-ls-vehicle]");
  const say = (text) => {
    document.querySelector("[data-ls-vehicle-text]").textContent = text;
    box.hidden = false;
  };
  const v = fromSlugs(raw);
  const rule = resolve(v);
  if (!rule) {
    const words = [raw.year, v.make ?? raw.make, v.model ?? raw.model].filter(Boolean).join(" ") || "that engine";
    say(`We don’t have a kit for ${words} yet.`);
    return box.scrollIntoView({ block: "center" });
  }
  if (isAvailable(rule.platform)) return location.replace(vehicleUrl(v, rule));

  const group = findPlatform(rule.platform);
  if (!group.code) return;
  setCode(group.code, v.year);
  const other = groupForCodeYear(group.code, v.year);   // 2004 only: the other kit may be on sale
  say([
    `The kit for your ${describeVehicle(v)} isn’t available yet.`,
    other?.available && `Some 2004 engines need the ${other.display_name} kit instead. Choose “Find my kit” above and we’ll check your head bolts.`,
    ...vehicleWarnings(v),
  ].filter(Boolean).join(" "));
  const card = document.getElementById(slug(group.code));
  card.querySelector("h3").after(box);
  card.scrollIntoView({ block: "start" });
}

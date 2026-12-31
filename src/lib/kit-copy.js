/**
 * kit-copy.js — the words on an LS kit page that differ from code to code
 * (ADR-005): title, search description and intro. Built from the facts in
 * fitment/platforms.json and vehicle-map.json so 13 pages aren't near copies and
 * nothing is typed twice. Text in the Shopify Platform entry wins over this.
 */
import { boltsOn, lsCode, siblingOf, vehiclesFor, yearsLabel } from "./fitment.js";

/** @param {import("./fitment.js").Platform} p a group with an RPO code */
export function lsKitCopy(p) {
  const c = lsCode(p.code);
  const years = yearsLabel(p);
  const block = `${c.block.toLowerCase()}-block`;
  const vehicles = vehiclesFor(p.handle).map((v) => v.replace(/ \(.*$/, "").replace(/^\S+ /, ""));
  const names = [...new Set(vehicles)].slice(0, 3);
  const from = names.length ? ` Found in the ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]}.` : "";
  const bolts = !siblingOf(p) ? ""
    : boltsOn(p) === "longer" ? " For cylinder heads with 8 longer head bolts out of 10."
    : " For cylinder heads with 10 large head bolts of the same length.";
  return {
    heading: `${p.code} ${c.displacement} engine hardware kit, ${years}`,
    title: `${p.code} ${c.displacement} Engine Hardware Kit, ${years} GM LS | OrganizeYourNuts`,
    description: `Engine hardware kit for the GM ${p.code}, a ${c.displacement} ${c.generation} ${block} V8 from ${years} vehicles.${from}${bolts}`,
    lede: `For the GM ${p.code}: a ${c.displacement} ${c.generation} V8 with an ${c.block.toLowerCase()} block, from ${years} vehicles.${bolts}`,
  };
}

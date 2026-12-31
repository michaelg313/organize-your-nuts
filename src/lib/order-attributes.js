/**
 * order-attributes.js — what a kit line says on the Shopify order and packing
 * slip (ADR-004 §3, ADR-005). A kit is bought either by vehicle or by confirmed
 * engine; there is one function for each. Storage lines carry nothing.
 *
 * Separate from cart.js so the nav's cart count, which is on every page,
 * doesn't download the fitment data.
 */
import { VEHICLE_KEYS, PLATFORM_KEY, CODE_KEY, ENGINE_YEAR_KEY, FITMENT_KEY, BOLTS_KEY, CONFIRMED, BOLT_ANSWERS } from "./cart.js";
import { findPlatform, yearsLabel } from "./fitment.js";

/**
 * The attributes written onto a kit line bought by vehicle — and from there onto
 * the Shopify order. `bolts` is the 2004 answer ("same" | "longer"), or null.
 */
export function vehicleAttributes(v, platform, bolts = null) {
  const code = findPlatform(platform)?.code;
  return [
    ...VEHICLE_KEYS.map((key) => ({ key, value: v[key.toLowerCase()] })),
    { key: PLATFORM_KEY, value: platform },
    ...(code ? [{ key: CODE_KEY, value: code }] : []),
    ...(bolts ? [{ key: BOLTS_KEY, value: BOLT_ANSWERS[bolts] }] : []),
  ];
}

/**
 * The attributes for a kit bought by confirmed engine, with no vehicle (ADR-004 §3).
 * `year` is the exact year if the shopper chose one; otherwise the group's range.
 */
export function engineAttributes(platform, year = null, bolts = null) {
  const p = findPlatform(platform);
  return [
    { key: PLATFORM_KEY, value: platform },
    ...(p?.code ? [{ key: CODE_KEY, value: p.code }, { key: ENGINE_YEAR_KEY, value: year || yearsLabel(p) }] : []),
    { key: FITMENT_KEY, value: CONFIRMED },
    ...(bolts ? [{ key: BOLTS_KEY, value: BOLT_ANSWERS[bolts] }] : []),
  ];
}

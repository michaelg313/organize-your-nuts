# ADR-004 — Engine-First Shopping, and an Engine-and-Storage Launch

**Status:** Accepted
**Date:** 2026-12-23
**Decides:** what the store sells at launch, and how a shopper gets to a kit. Changes three things settled
earlier (listed in §4). ADR-003 is unchanged.

---

## 1. Decision

1. **Launch with engine kits and storage only.** The five transmission, steering, suspension, axle and trim
   products are held back and added later. *(Operator's decision, 2026-12-23.)*
2. **Shopping by engine is the main path.** Home and `/hardware-kits` lead with one tile per engine
   platform, linking to its existing `/hardware-kits/<platform>` page.
3. **Year / make / model / engine stays as the helper.** Same picker, same data, moved below the tiles under
   "Not sure which engine? Look up your vehicle."
4. **A kit can be bought by engine, without a vehicle.** The shopper confirms the engine instead (§3).

## 2. Reasoning

- **Engine kits fit engines; the other kits don't.** ADR-001 §2.1 holds for a main cap bolt set. It does not
  hold for a steering rack kit: a Camaro and a Silverado 1500 share `ls-gen3-early` but not a steering rack.
  Steering, suspension, axle and trim depend on the chassis, and a transmission kit on the transmission.
  Tagging them by engine platform makes fitment claims the data can't support.
- **One tag looks wrong already.** The 6L80 kit is on `ls-gen3-early` (1997–2003). The 6L80 is believed to
  have arrived around 2006. Check it before the kit returns.
- **Engine swaps are shut out today.** Add to cart requires a covered vehicle, so someone putting an LS in a
  1972 Nova can't order a kit that fits their engine.
- **Vehicle lookup still earns its place.** Many shoppers know their truck, not their engine family, and the
  year decides which LS kit is right (head-bolt length, ADR-003).
- **The search strategy is unaffected.** Platform pages and their URLs don't change (ADR-001 §2.2).

## 3. Buying by engine

On a platform page with no vehicle set, "Add to cart" asks the shopper to do one of two things:

- **Confirm the engine:** a checkbox naming the platform, such as "My engine is a GM LS Gen III from a
  1997–2003 vehicle."
- **Look up the vehicle** with the picker, as now.

Rules:

- **The year is the year of the vehicle the engine came from**, not the car it is going into. The page says so.
- **Not sure means not confirmed.** The shopper is pointed to the vehicle lookup or the contact page.
- **The confirmation covers one platform page** and is not saved between visits.
- **The order records which path was used.** Vehicle orders keep Year / Make / Model / Engine / Platform.
  Engine orders carry `Platform` and `Fitment: Engine confirmed by customer`.
- **The cart must not claim more than it knows.** A vehicle line says "Fits your Silverado 1500". An engine
  line says "For GM LS — Gen III, 1997–2003".
- A kit still can't reach the cart with neither a vehicle nor a confirmation. Storage still needs neither.

The returns policy is unchanged: free, any reason, 30 days.

## 4. What this changes in earlier records

| Earlier | Now |
|---|---|
| ADR-001 §2.1: the design requires an engine, chosen through the vehicle picker, before results | An engine tile goes straight to results |
| ADR-001 §5 Phase 5: kit lines carry the vehicle | Kit lines carry a vehicle **or** an engine confirmation |
| Phase 5 operator decision: no kit enters the cart without a vehicle | No kit enters without a vehicle **or** a confirmation |

ADR-001's launch scope of 30–50 SKUs also shrinks to four engine kits and one storage product today.

## 5. LS 2004–2007 needs its own engine kit

**Decided 2026-12-23: option A.** The operator will add a 2004–2007 LS engine kit before launch.

`ls-gen3-late` is only tagged with products being held back. With them gone it has nothing to sell, and
**the build refuses to publish** (ADR-001 §2.4). The 1997–2003 kit can't simply be tagged for both, because
its head bolts are the longer version. The options were:

- **A. Add a 2004–2007 LS engine kit before launch.** **Chosen.** It keeps every vehicle now covered. The bolt list must be
  verified, and the parts sourced, before the kit is stocked.
- **B. Leave LS 2004–2007 out at launch.** Remove the platform and its vehicle rules from the repo and restore
  them when the kit exists. Those vehicles disappear from the picker until then.

## 6. What is being traded away

1. **A smaller store** and smaller orders until the other kits return.
2. **Some certainty.** A confirmed engine is the shopper's word; a vehicle is checked against our rules. The
   year wording and the order record reduce that risk but don't remove it.

## 7. Alternatives rejected

| Alternative | Why rejected |
|---|---|
| **Engine only, no vehicle lookup** | Loses shoppers who know their vehicle but not their engine, and removes the check on the 2003/2004 LS split. |
| **Keep the vehicle required** | Keeps engine swaps out, for a check that tells us nothing when the engine isn't original. |
| **Launch everything as tagged** | Publishes chassis fitment claims that an engine platform can't support. |

## 8. Consequences

### Shopify (each change needs the operator's approval first)
- Create the 2004–2007 LS engine kit: System `engine`, Fits platforms `ls-gen3-late` only.
- Set to **Draft**: 6L80 Transmission Bolt Kit, Steering Rack Mounting Kit, Shock & Sway Bar Bolt Set,
  Differential Cover Bolt Kit, Interior Trim Clip Assortment. Nothing is deleted, and Draft also hides them
  from the Horizon fallback store.
- Edit the search descriptions on both LS platforms, which promise "engine, transmission, and chassis hardware".

### Repo (one follow-up PR)
- Home and `/hardware-kits`: engine tiles first, picker second.
- Platform pages: the confirmation step. Hide the "No fit for this platform: Transmissions, …" line, which
  would wrongly suggest those kits had been checked.
- Cart: recognise a kit by its System, not by having a vehicle. Otherwise an engine-confirmed kit is labelled
  "Storage".
- Copy: remove "transmission, steering, axle and trim" from Home, both Kits pages and their search descriptions.
- README: the test order uses the Interior Trim Clip kit. Use an engine kit, and test both buying paths.

No new dependency, page template or URL.

### Order of work
1. The 2004–2007 LS engine kit is created in Shopify and published to Headless.
2. The follow-up PR is built and reviewed.
3. The Shopify changes and that PR's merge happen in the same sitting. **Drafting the products first makes
   every build fail** until the new LS kit exists; the live site would keep serving its last good version.

### Bringing the other kits back
Chassis kits need fitment by vehicle or chassis, and transmission kits by transmission. That is a separate
decision, made before any of them is set to Active again.

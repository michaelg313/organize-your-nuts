# ADR-005 — LS Engine Kits Sold by RPO Code

**Status:** Accepted
**Date:** 2026-12-31
**Decides:** how LS engine kits are grouped and sold. Also builds the website changes ADR-004 decided.
Replaces the two groups `ls-gen3-early` and `ls-gen3-late`.

---

## 1. Decision

1. **Every LS RPO code gets its own kit**, split by year where the head bolts changed. LR4, LM7, LM4, LQ4,
   LQ9 and LS1 have an early and a late kit; LS3 has one. That is 13 engine groups. *(Operator's decision.)*
2. **The family is called "GM LS"**, not "LS Gen III", because the LS3 is Gen IV.
3. **The year is always the year of the vehicle the engine came from**, not the car it is going into.
4. **Any 2004 LS engine gets a head-bolt question** before its kit can go in the cart (§3).
5. **Each group has an `available` setting.** All 13 start switched off and are launched one at a time (§4).
6. **`/ls-engines`** lists the codes and leads to the kit pages. The old pages redirect to it permanently.

## 2. An exception to ADR-003

ADR-003 §1 says to split a group only when a kit we sell fits one side and not the other. Some of these
splits don't meet that test. This is deliberate: RPO codes are how LS owners identify and search for their
engine, and one kit per code means the shopper never has to work out which codes a kit covers. The cost is
more Shopify entries, products and stock to keep in step. **The ADR-003 rule still applies to every other
engine family.**

## 3. The 2004 check

The head bolts changed around 2004, so the year alone doesn't settle it. For any 2004 LS engine, chosen by
code or by vehicle, the kit page asks:

> Look at the 10 large head bolts on one cylinder head. Are they all the same length?

| Answer | What happens |
|---|---|
| Yes, all the same | The late kit. The order records `Head bolts: all same length`. |
| No, 8 are longer | The early kit for the same code, confirmed there. The order records `Head bolts: 8 longer`. |
| Not sure | A link to the contact page. The kit can't be added to the cart. |

- **A page whose years include 2004 asks for the year first.** Otherwise a shopper arriving from a search
  could confirm "2004–2007" and never see the question. "Not sure of the exact year" counts as maybe 2004.
- **A saved vehicle never overrides an engine year in the address**, for the same reason.
- The tick is never saved, and is cleared whenever the year or the bolt answer changes.

## 4. The `available` setting

`available` in `fitment/platforms.json` is the only switch.

| | `false` | `true` |
|---|---|---|
| Kit page, footer link, sitemap entry | none | yes |
| Counted on Home and About | no | yes |
| Shopify checks | skipped | the build fails without a Platform entry and at least one kit |
| `/ls-engines` | "Not available yet", with a contact link | link to the kit |
| Vehicle lookup | goes to that code on `/ls-engines`, which says so | goes to the kit page |

This keeps ADR-001 §2.4 (never publish an empty page) while letting unfinished kits sit safely in the repo.

## 5. What an order records

| Bought by | Order details |
|---|---|
| Vehicle | `Year`, `Make`, `Model`, `Engine`, `Platform`, `Engine code` |
| Engine | `Platform`, `Engine code`, `Engine year`, `Fitment: Engine confirmed by customer` |
| Either, 2004 LS | also `Head bolts` |

`Engine year` is the exact year if the shopper chose one, otherwise the group's range. Small-Block Chevy and
Toyota orders have no engine code or year. Storage records nothing.

## 6. Not covered, on purpose

- **1997–98 LS1:** different valve cover hardware.
- **LS6** (2004–2005 Cadillac CTS-V, 2001–2004 Corvette Z06). Corvette shoppers for those years are warned.
- **L59 and L33** 5.3L trucks. LM7 shoppers from 2002 on are warned.
- **VIN characters for LS1 and LS3** aren't confirmed, so they aren't shown.

## 7. Rejected

| Alternative | Why |
|---|---|
| Two general LS groups with a list of codes on each | Shoppers search by code, and would have to check the list themselves. |
| Splitting 2004 by build month | The shopper usually has an engine, not the donor vehicle. The bolts can be looked at. |
| Adding each group only when its kit exists | Vehicle rules would have to be removed and re-added, and shoppers would find nothing at all for their engine. |

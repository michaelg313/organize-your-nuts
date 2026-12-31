# Shopify checklist — LS kits by RPO code

For [ADR-005](../ADR-005-ls-kits-by-rpo.md). Nothing here has been done yet. Do the steps in order: some of
them break the website's build if they are done early.

## 1. Merge the pull request first

- [ ] Merge it, and check the live site shows `/ls-engines`.

The old site needs the `ls-gen3-late` products to exist. Setting them to Draft before the merge would make every build fail.

## 2. Set the five held-back products to Draft

- [ ] 6L80 Transmission Bolt Kit
- [ ] Steering Rack Mounting Kit
- [ ] Shock & Sway Bar Bolt Set
- [ ] Differential Cover Bolt Kit
- [ ] Interior Trim Clip Assortment
- [ ] Then redeploy in Vercel (Deployments → latest → Redeploy), so the three on the Toyota page disappear.

## 3. Create the 13 Platform entries

Content → Metaobjects → Platform → Add entry. Set each one **Active**. The **handle** must match exactly;
Shopify makes one up from the name, so change it.

**1. `lr4-early`**
- Name: GM LS LR4 4.8L, 1999–2003
- Description: For the GM LR4: a 4.8L Gen III V8 with an iron block, from 1999–2003 vehicles. For cylinder heads with 8 longer head bolts out of 10.
- SEO title: LR4 4.8L Engine Hardware Kit, 1999–2003 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LR4, a 4.8L Gen III iron-block V8 from 1999–2003 vehicles. Found in the Silverado 1500, Sierra 1500 and Tahoe. For cylinder heads with 8 longer head bolts out of 10.

**2. `lr4-late`**
- Name: GM LS LR4 4.8L, 2004–2007
- Description: For the GM LR4: a 4.8L Gen III V8 with an iron block, from 2004–2007 vehicles. For cylinder heads with 10 large head bolts of the same length.
- SEO title: LR4 4.8L Engine Hardware Kit, 2004–2007 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LR4, a 4.8L Gen III iron-block V8 from 2004–2007 vehicles. Found in the Silverado 1500, Silverado 1500 Classic and Sierra 1500. For cylinder heads with 10 large head bolts of the same length.

**3. `lm7-early`**
- Name: GM LS LM7 5.3L, 1999–2003
- Description: For the GM LM7: a 5.3L Gen III V8 with an iron block, from 1999–2003 vehicles. For cylinder heads with 8 longer head bolts out of 10.
- SEO title: LM7 5.3L Engine Hardware Kit, 1999–2003 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LM7, a 5.3L Gen III iron-block V8 from 1999–2003 vehicles. Found in the Silverado 1500, Sierra 1500 and Tahoe. For cylinder heads with 8 longer head bolts out of 10.

**4. `lm7-late`**
- Name: GM LS LM7 5.3L, 2004–2007
- Description: For the GM LM7: a 5.3L Gen III V8 with an iron block, from 2004–2007 vehicles. For cylinder heads with 10 large head bolts of the same length.
- SEO title: LM7 5.3L Engine Hardware Kit, 2004–2007 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LM7, a 5.3L Gen III iron-block V8 from 2004–2007 vehicles. Found in the Silverado 1500, Silverado 1500 Classic and Sierra 1500. For cylinder heads with 10 large head bolts of the same length.

**5. `lm4-early`**
- Name: GM LS LM4 5.3L aluminum, 2003
- Description: For the GM LM4: a 5.3L Gen III V8 with an aluminum block, from 2003 vehicles. For cylinder heads with 8 longer head bolts out of 10.
- SEO title: LM4 5.3L Engine Hardware Kit, 2003 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LM4, a 5.3L Gen III aluminum-block V8 from 2003 vehicles. For cylinder heads with 8 longer head bolts out of 10.

**6. `lm4-late`**
- Name: GM LS LM4 5.3L aluminum, 2004–2005
- Description: For the GM LM4: a 5.3L Gen III V8 with an aluminum block, from 2004–2005 vehicles. For cylinder heads with 10 large head bolts of the same length.
- SEO title: LM4 5.3L Engine Hardware Kit, 2004–2005 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LM4, a 5.3L Gen III aluminum-block V8 from 2004–2005 vehicles. For cylinder heads with 10 large head bolts of the same length.

**7. `lq4-early`**
- Name: GM LS LQ4 6.0L, 1999–2003
- Description: For the GM LQ4: a 6.0L Gen III V8 with an iron block, from 1999–2003 vehicles. For cylinder heads with 8 longer head bolts out of 10.
- SEO title: LQ4 6.0L Engine Hardware Kit, 1999–2003 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LQ4, a 6.0L Gen III iron-block V8 from 1999–2003 vehicles. Found in the Silverado 2500HD, Sierra 2500HD and Yukon XL. For cylinder heads with 8 longer head bolts out of 10.

**8. `lq4-late`**
- Name: GM LS LQ4 6.0L, 2004–2007
- Description: For the GM LQ4: a 6.0L Gen III V8 with an iron block, from 2004–2007 vehicles. For cylinder heads with 10 large head bolts of the same length.
- SEO title: LQ4 6.0L Engine Hardware Kit, 2004–2007 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LQ4, a 6.0L Gen III iron-block V8 from 2004–2007 vehicles. Found in the Silverado 2500HD, Sierra 2500HD and Yukon XL. For cylinder heads with 10 large head bolts of the same length.

**9. `lq9-early`**
- Name: GM LS LQ9 6.0L, 2002–2003
- Description: For the GM LQ9: a 6.0L Gen III V8 with an iron block, from 2002–2003 vehicles. For cylinder heads with 8 longer head bolts out of 10.
- SEO title: LQ9 6.0L Engine Hardware Kit, 2002–2003 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LQ9, a 6.0L Gen III iron-block V8 from 2002–2003 vehicles. Found in the Escalade. For cylinder heads with 8 longer head bolts out of 10.

**10. `lq9-late`**
- Name: GM LS LQ9 6.0L, 2004–2007
- Description: For the GM LQ9: a 6.0L Gen III V8 with an iron block, from 2004–2007 vehicles. For cylinder heads with 10 large head bolts of the same length.
- SEO title: LQ9 6.0L Engine Hardware Kit, 2004–2007 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LQ9, a 6.0L Gen III iron-block V8 from 2004–2007 vehicles. Found in the Escalade. For cylinder heads with 10 large head bolts of the same length.

**11. `ls1-early`**
- Name: GM LS LS1 5.7L, 1999–2003
- Description: For the GM LS1: a 5.7L Gen III V8 with an aluminum block, from 1999–2003 vehicles. For cylinder heads with 8 longer head bolts out of 10.
- SEO title: LS1 5.7L Engine Hardware Kit, 1999–2003 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LS1, a 5.7L Gen III aluminum-block V8 from 1999–2003 vehicles. Found in the Camaro, Firebird and Corvette. For cylinder heads with 8 longer head bolts out of 10.

**12. `ls1-late`**
- Name: GM LS LS1 5.7L, 2004
- Description: For the GM LS1: a 5.7L Gen III V8 with an aluminum block, from 2004 vehicles. For cylinder heads with 10 large head bolts of the same length.
- SEO title: LS1 5.7L Engine Hardware Kit, 2004 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LS1, a 5.7L Gen III aluminum-block V8 from 2004 vehicles. Found in the Corvette and GTO. For cylinder heads with 10 large head bolts of the same length.

**13. `ls3`**
- Name: GM LS LS3 6.2L, 2008–2017
- Description: For the GM LS3: a 6.2L Gen IV V8 with an aluminum block, from 2008–2017 vehicles.
- SEO title: LS3 6.2L Engine Hardware Kit, 2008–2017 GM LS | OrganizeYourNuts
- SEO description: Engine hardware kit for the GM LS3, a 6.2L Gen IV aluminum-block V8 from 2008–2017 vehicles.

## 4. Turn "LS Complete Engine Hardware Kit" into the LM7 1999–2003 kit

Change this product; don't delete it.

- [ ] Title: **LM7 5.3L Engine Hardware Kit, 1999–2003 GM LS**
- [ ] Fits platforms: remove the old LS group and pick **GM LS LM7 5.3L, 1999–2003** only
- [ ] System: stays `engine`
- [ ] Description: replace "LS Engine swap" with your own words
- [ ] Price: owner to decide whether the current price stays
- [ ] Clear the product **Category** "Motor Vehicle Engines" (it isn't an engine)
- [ ] Stock: stays 0 until the contents are verified for the LM7

## 5. Create the other 12 products

For each: System `engine`, **one** Fits platforms entry, Storage type blank, price **owner to decide**,
track inventory on, stock **0**, published to **Headless** and **Online Store**. Keep each one in **Draft**
until its contents are verified and it has a price.

| # | Suggested title | Fits platforms | |
|---|---|---|---|
| 1 | LR4 4.8L Engine Hardware Kit, 1999–2003 GM LS | `lr4-early` | New |
| 2 | LR4 4.8L Engine Hardware Kit, 2004–2007 GM LS | `lr4-late` | New |
| 3 | LM7 5.3L Engine Hardware Kit, 1999–2003 GM LS | `lm7-early` | **Convert the existing kit** (step 4) |
| 4 | LM7 5.3L Engine Hardware Kit, 2004–2007 GM LS | `lm7-late` | New |
| 5 | LM4 5.3L aluminum Engine Hardware Kit, 2003 GM LS | `lm4-early` | New |
| 6 | LM4 5.3L aluminum Engine Hardware Kit, 2004–2005 GM LS | `lm4-late` | New |
| 7 | LQ4 6.0L Engine Hardware Kit, 1999–2003 GM LS | `lq4-early` | New |
| 8 | LQ4 6.0L Engine Hardware Kit, 2004–2007 GM LS | `lq4-late` | New |
| 9 | LQ9 6.0L Engine Hardware Kit, 2002–2003 GM LS | `lq9-early` | New |
| 10 | LQ9 6.0L Engine Hardware Kit, 2004–2007 GM LS | `lq9-late` | New |
| 11 | LS1 5.7L Engine Hardware Kit, 1999–2003 GM LS | `ls1-early` | New |
| 12 | LS1 5.7L Engine Hardware Kit, 2004 GM LS | `ls1-late` | New |
| 13 | LS3 6.2L Engine Hardware Kit, 2008–2017 GM LS | `ls3` | New |

## 6. Retire the two old Platform entries, last

- [ ] Check nothing Active still links to `ls-gen3-early` or `ls-gen3-late`, then delete both.

If an Active product still links only to a deleted entry, the website's build fails.

## Then switch kits on

One at a time, with the steps in [README → Switch on an LS kit](../README.md#switch-on-an-ls-kit).
Order: LR4, LM7, LQ4 and LQ9, then LS1. LS3 and LM4 stay off until their hardware is confirmed.
**Switch on both halves of a code together if you can**, so a 2004 shopper can buy whichever kit their bolts need.

/**
 * add-to-cart.js — the "Add to cart" buttons on /hardware-kits/<platform> and
 * (Phase 6) on the Hardware Storage category pages.
 *
 * 1. Stock: on page load, ask Shopify which products can be sold right now and
 *    set each button to "Add to cart" or "Out of stock". If Shopify can't be
 *    reached, the build-time state in the HTML stays as it is.
 * 2. Fitment: a kit only goes in the cart with a vehicle or a confirmed engine
 *    (ADR-004 §3), and a 2004 LS only after the head-bolt question (ADR-005).
 *    fit-panel.js decides that. Until it is settled, the button scrolls to the
 *    panel, which says what is still needed.
 * 3. The kit line carries the vehicle, or the engine and the confirmation, as
 *    line-item attributes, so the Shopify order and packing slip say what the
 *    kit was bought for (src/lib/order-attributes.js).
 * 4. Storage (Phase 6): buttons marked `data-storage` skip all that and go in
 *    with NO attributes (ADR-001 §5 Phase 5). Every other button needs fitment
 *    — so a storage button that lost its marking is refused, never a kit let in.
 */
import { addLine, stockFor } from "../lib/cart.js";
import { kitAttributes, askForFitment } from "./fit-panel.js";

const buttons = [...document.querySelectorAll("[data-add-to-cart]")];
const status = document.querySelector("[data-cart-status]");

if (buttons.length) init();

function setStock(button, inStock) {
  button.dataset.inStock = inStock ? "yes" : "no";
  button.disabled = !inStock;
  if (inStock) button.removeAttribute("aria-disabled");
  else button.setAttribute("aria-disabled", "true");
  button.textContent = inStock ? "Add to cart" : "Out of stock";
}

function init() {
  // Build-time state first; the live answer replaces it.
  for (const b of buttons) b.dataset.inStock = b.disabled ? "no" : "yes";

  const ids = buttons.map((b) => b.dataset.variant).filter(Boolean);
  stockFor(ids)
    .then((stock) => {
      for (const b of buttons) if (stock.has(b.dataset.variant)) setStock(b, stock.get(b.dataset.variant));
    })
    .catch(() => { /* already logged as [cart]; keep the build-time state */ });

  for (const b of buttons) b.addEventListener("click", () => add(b));
}

async function add(button) {
  const card = button.closest(".prod");
  const error = card?.querySelector("[data-add-error]");
  if (error) error.hidden = true;

  // Storage: no attributes. Anything else is a kit and needs a vehicle or a confirmed engine.
  let attributes = [];
  if (!("storage" in button.dataset)) {
    attributes = kitAttributes();
    if (!attributes) return askForFitment(button.dataset.title);
  }

  button.disabled = true;
  button.textContent = "Adding…";
  try {
    const { notices } = await addLine({
      variantId: button.dataset.variant,
      quantity: 1,
      attributes,
    });
    if (notices.length && error) {
      // Added, but not quite as asked — e.g. "We don't have that many in stock."
      error.textContent = notices.join(" ");
      error.hidden = false;
    }
    button.textContent = "Added ✓";
    if (status) status.textContent = `${button.dataset.title} added to your cart.`;
    setTimeout(() => setStock(button, true), 1800);
  } catch (e) {
    const outOfStock = /out of stock/i.test(e.shopperMessage ?? "");
    setStock(button, !outOfStock);
    if (error) {
      error.textContent = e.shopperMessage ?? "Something went wrong with the cart. Please try again in a moment.";
      error.hidden = false;
    }
  }
}

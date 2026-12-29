import { useEffect, useRef, useLayoutEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocation, Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import ProductImage from "./ProductImage";
export const ease = [0.22, 1, 0.36, 1];
export function StoreMotion() {
  const reduced = useReducedMotion(),
    { pathname } = useLocation();

  useEffect(() => {
    if (reduced || pathname.startsWith("/admin")) return;
    let scroll,
      live = true;
    import("lenis").then(({ default: Lenis }) => {
      if (live)
        scroll = new Lenis({
          autoRaf: true,
          autoToggle: false,
          duration: 0.6,
          anchors: true,
          allowNestedScroll: true,
          prevent: (node) => node.closest?.("dialog"),
        });
    });
    return () => {
      live = false;
      scroll?.destroy();
    };
  }, [reduced, pathname]);
  useLayoutEffect(() => {
    if (
      reduced ||
      !["/", "/hero"].includes(pathname) ||
      !Element.prototype.animate
    )
      return;
    const key = "intro:" + pathname;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {
      /* Private browsing */
    }
    const brand = document.querySelector(".store-header .wordmark");
    if (!brand) return;
    const veil = document.createElement("div");
    veil.className = "logo-veil";
    brand.before(veil);
    brand.closest("header").classList.remove("away");
    brand.classList.add("flying-brand");
    const box = brand.getBoundingClientRect();
    const scale = Math.min(2.2, (innerWidth * 0.76) / box.width);
    const center = `translate(calc(50vw - ${box.left}px - 50%), calc(50dvh - ${box.top}px - 50%)) scale(${scale})`;
    const enter = brand.animate(
      [
        {
          transform: center + " translateY(10px) scale(.85)",
          opacity: 0,
          easing: "cubic-bezier(.22,1,.36,1)",
        },
        { transform: center, opacity: 1, offset: 0.24 },
        {
          transform: center,
          opacity: 1,
          offset: 0.77,
          easing: "cubic-bezier(.22,1,.36,1)",
        },
        { transform: "none", opacity: 1 },
      ],
      { duration: 2600 },
    );
    const fade = veil.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.77 }, { opacity: 0 }],
      {
        duration: 2600,
        fill: "forwards",
      },
    );
    const skip = () => enter.finish();
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);
    window.addEventListener("wheel", skip);
    const cleanup = () => {
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("wheel", skip);
      brand.classList.remove("flying-brand");
      veil.remove();
      window.dispatchEvent(new Event("introend"));
      enter.cancel();
      fade.cancel();
    };
    enter.onfinish = () => {
      try {
        sessionStorage.setItem(key, "1");
      } catch {
        /* Private browsing */
      }
      cleanup();
    };
    return cleanup;
  }, [pathname, reduced]);
  useEffect(() => {
    const header = document.querySelector(".store-header");
    let previous = scrollY;
    function scroll() {
      const now = scrollY;
      header.classList.toggle("solid", now > 40);
      if (Math.abs(now - previous) > 6) {
        header.classList.toggle("away", now > previous && now > 120);
        previous = now;
      }
    }
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  return (
    <>
      <Drawer />
    </>
  );
}
function Drawer() {
  const { cart, total } = useCart(),
    panel = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const open = () => {
      if (!panel.current.open) panel.current.showModal();
    };
    window.addEventListener("bag", open);
    return () => window.removeEventListener("bag", open);
  }, []);
  return (
    <dialog
      data-lenis-prevent
      ref={panel}
      className="bag"
      aria-label="Shopping cart"
      onClick={(e) => {
        if (e.target === panel.current) panel.current.close();
      }}
    >
      <div className="p-6">
        <button
          className="float-right underline"
          onClick={() => panel.current.close()}
        >
          Close
        </button>
        <h2 className="font-display text-3xl mb-8">Added to cart</h2>
        {cart.items.map((item, i) => (
          <motion.div
            key={item._id}
            initial={false}
            className="bag-line flex gap-4 items-center border-b py-4"
            style={{ animationDelay: reduced ? "0s" : i * 0.06 + "s" }}
          >
            <div className="w-16 h-20 grid place-items-center">
              {item.product && <ProductImage product={item.product} />}
            </div>
            <div>
              {item.product?.name}
              <p>
                {item.colour} {item.size} × {item.quantity}
              </p>
            </div>
          </motion.div>
        ))}
        <div className="flex justify-between my-6">
          <strong>Total</strong>₹{total}
        </div>
        <Link
          className="btn-primary w-full"
          onClick={() => panel.current.close()}
          to="/cart"
        >
          View cart
        </Link>
        <button className="w-full my-3" onClick={() => panel.current.close()}>
          Continue shopping
        </button>
      </div>
    </dialog>
  );
}
export function added(source) {
  const target = document.getElementById("cart-target");
  const open = () => window.dispatchEvent(new Event("bag"));
  if (
    !source ||
    !target ||
    matchMedia("(prefers-reduced-motion:reduce)").matches
  )
    return open();
  const a = source.getBoundingClientRect(),
    b = target.getBoundingClientRect();
  const thumb = source.cloneNode(true);
  thumb.setAttribute("inert", "");
  thumb.setAttribute("aria-hidden", "true");
  Object.assign(thumb.style, {
    position: "fixed",
    zIndex: 90,
    top: a.top + "px",
    left: a.left + "px",
    width: a.width + "px",
    height: a.height + "px",
    pointerEvents: "none",
    transformOrigin: "0 0",
    viewTransitionName: "none",
  });
  document.body.append(thumb);
  thumb
    .animate(
      [
        { opacity: 0.8, transform: "scale(1)" },
        {
          opacity: 0,
          transform:
            "translate(" +
            (b.left - a.left) +
            "px," +
            (b.top - a.top) +
            "px) scale(.07)",
        },
      ],
      { duration: 600, easing: "cubic-bezier(.22,1,.36,1)" },
    )
    .finished.finally(() => {
      thumb.remove();
      open();
    });
}

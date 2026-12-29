import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { savedKey, saved } from "../components/Heart";
import { useAuth } from "../context/AuthContext";
import ProductCard from "../components/ProductCard";
import api from "../api/axios";
export function Saved() {
  const { user } = useAuth(),
    [rows, set] = useState(null);
  useEffect(() => {
    let version = 0;
    const load = async () => {
      const n = ++version,
        ids = saved(savedKey(user)),
        chunks = [];
      for (let i = 0; i < ids.length; i += 50)
        chunks.push(api.get("/products/batch", { params: { ids: ids.slice(i, i + 50).join(",") } }));
      try {
        const rows = (await Promise.all(chunks)).flatMap((r) => r.data.products);
        const byId = new Map(rows.map((p) => [p._id, p]));
        if (version === n) set(ids.map((id) => byId.get(id)));
      } catch {
        if (version === n) set(ids.map(() => null));
      }
    };
    load();
    window.addEventListener("saved", load);
    return () => window.removeEventListener("saved", load);
  }, [user]);
  return (
    <section className="store-width py-16">
      <h1 className="font-display text-4xl mb-8">Saved on this device</h1>
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        {!rows
          ? "Loading…"
          : rows.length
            ? rows.map((p, i) => (p ? <ProductCard key={p._id} product={p} /> : <p key={i}>Unavailable</p>))
            : "Select a heart to save an item."}
      </div>
    </section>
  );
}
const help = {
  sizes: [
    "Size guide",
    "Open a product and choose Size guide to switch between centimetres and inches. Measure height barefoot and chest around the fullest point.",
  ],
  returns: [
    "Returns & exchanges",
    "Open My orders, select a delivered order and submit the item, quantity and desired size. A request does not guarantee a replacement. TODO — confirm eligibility, collection and refund terms.",
  ],
  shipping: [
    "Shipping",
    "Check order history for tracking once supplied. TODO — confirm service areas, charges and delivery windows.",
  ],
  faq: [
    "Frequently asked questions",
    "Where is my uniform? Choose Schools, find your school and select a category. How do I change size? In your cart, use the size selector before checkout.",
  ],
  about: ["About", "ShopMyUniform helps families find uniforms by school."],
  contact: [
    "Contact",
    "Sign in to use support chat. TODO — add verified business address, email, phone and WhatsApp.",
  ],
  bulk: ["Institution orders", "TODO — confirm the bulk ordering contact and process."],
  privacy: ["Privacy", "TODO — insert approved privacy, retention and deletion terms."],
  terms: ["Terms", "TODO — insert approved terms of sale."],
  refund: ["Refunds", "TODO — confirm refund eligibility and timelines."],
};
export function Help() {
  const { topic } = useParams();
  const [title, text] = help[Object.hasOwn(help, topic) ? topic : "faq"];
  return (
    <article className="mx-auto max-w-2xl px-6 py-20 space-y-8">
      <h1 className="font-display text-4xl">{title}</h1>
      <p>{text}</p>
      <Link className="underline" to="/#products">
        Explore uniforms
      </Link>
    </article>
  );
}

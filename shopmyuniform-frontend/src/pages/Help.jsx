import { topics } from "./topics.mjs";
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

export function Help() {
  const { topic } = useParams();
  const key = Object.hasOwn(topics, topic) ? topic : "faq";
  const [title, picture, lead, sections] = topics[key];
  const { user } = useAuth();
  const support = ["bulk", "contact"].includes(key);
  const track = ["shipping", "refund", "returns"].includes(key);
  return (
    <article className="help-story store-width">
      <header className="help-cover">
        <div>
          <Link to="/">ShopMyUniform</Link>
          <h1>{title}</h1>
          <p>{lead}</p>
        </div>
        <img src={"/" + picture + ".webp"} alt="" width="680" height="440" />
      </header>
      <div className="help-body">
        <section>
          {sections.map(([label, body]) =>
            key === "faq" ? (
              <details key={label}>
                <summary>{label}</summary>
                <p>{body}</p>
              </details>
            ) : (
              <section key={label}>
                <h2>{label}</h2>
                <p>{body}</p>
              </section>
            ),
          )}
          {["terms", "privacy", "refund", "shipping", "returns"].includes(key) && (
            <p className="help-note">
              Customer guidance only. The full policy has not been published. Please confirm any specific
              conditions with support before ordering.
            </p>
          )}
          {support && user && !user.guest ? (
            <button
              className="btn-primary"
              onClick={() => document.querySelector("[data-chat-widget]")?.click()}
            >
              Toggle support chat
            </button>
          ) : (
            <Link
              className="btn-primary"
              to={support ? "/login" : track ? "/orders" : key === "sizes" ? "/shop" : "/#schools"}
            >
              {support
                ? "Sign in for support"
                : track
                  ? "Track orders"
                  : key === "sizes"
                    ? "Find an item"
                    : "Find your school"}
            </Link>
          )}
        </section>
        <aside>
          <h2>More help</h2>
          {["sizes", "shipping", "returns", "refund", "faq", "contact"]
            .filter((k) => k !== key)
            .map((k) => (
              <Link key={k} to={"/help/" + k}>
                {topics[k][0]} <span aria-hidden="true">↗</span>
              </Link>
            ))}
        </aside>
      </div>
    </article>
  );
}

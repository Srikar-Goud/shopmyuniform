import { gallery } from "../catalogImages.mjs";
import { Skeleton } from "../components/Placeholder";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { added } from "../components/Motion";
import { useLocation, Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import ProductImage, { imageUrl } from "../components/ProductImage";
import ProductCard from "../components/ProductCard";

function Guide({ product }) {
  const [inch, toggle] = useState(false);
  const ref = useRef(null);
  const keys = ["heightCm", "chestIn", "waistCm", "lengthCm", "shoulderCm", "inseamCm"];
  return (
    <>
      <button className="underline" onClick={() => ref.current.showModal()}>
        Size guide
      </button>
      <dialog className="m-auto max-w-[94vw] p-6 rounded-lg" ref={ref} aria-label="Size guide">
        <button className="float-right underline" onClick={() => ref.current.close()}>
          Close
        </button>
        <h2 className="font-display text-3xl">{product.category} measurements</h2>
        <button className="btn-outline my-4" onClick={() => toggle(!inch)}>
          Show {inch ? "cm" : "inches"}
        </button>
        <div className="overflow-auto">
          <table className="text-sm">
            <thead>
              <tr>
                <th>Size</th>
                {keys.map((k) => (
                  <th className="p-2" key={k}>
                    {k.slice(0, -2)} ({inch ? "in" : "cm"})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {product.sizes.map((row) => (
                <tr className="border-t text-center" key={row.label}>
                  <th>{row.label}</th>
                  {keys.map((k) => (
                    <td className="p-2" key={k}>
                      {row[k]
                        ? ((row[k] * (k === "chestIn" ? 2.54 : 1)) / (inch ? 2.54 : 1)).toFixed(1)
                        : "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="max-w-lg my-4">
          Measure barefoot for height. Keep the tape level around the fullest chest and natural waist. Measure
          shoulder seam to seam, shoulder to hem for length and crotch to ankle for inseam. A dash means the
          measurement is unavailable.
        </p>
        {product.sizeGuideNotes}
      </dialog>
    </>
  );
}

export default function ProductDetail() {
  const { id } = useParams(),
    navigate = useNavigate(),
    { user } = useAuth(),
    { cart, addToCart } = useCart();
  const [product, set] = useState(useLocation().state?.preview),
    [related, more] = useState([]),
    [qty, count] = useState(1),
    [size, pick] = useState(""),
    [status, say] = useState(""),
    [image, show] = useState(0);
  const zoom = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    api
      .get("/products/" + id, { signal })
      .then(({ data: { product: p } }) => {
        document.title = p.name + " · ShopMyUniform";
        const meta = document.querySelector('meta[name="description"]');
        if (meta) meta.content = (p.description || p.name).slice(0, 160);
        show(0);
        count(1);
        set(p);
        const saved = sessionStorage.getItem("size:" + id);
        pick(p.sizes.find((s) => s.stock > 0 && s.label === saved)?.label || "");
        sessionStorage.removeItem("size:" + id);
        api
          .get("/products", { signal, params: { school: p.school?._id, limit: 5 } })
          .then(({ data }) => more(data.products.filter((v) => v._id !== id).slice(0, 4)))
          .catch(() => {});
      })
      .catch(() => {
        if (!signal.aborted) set(null);
      });
    return () => controller.abort();
  }, [id]);
  if (!product)
    return (
      <div className="p-16 text-center">
        {product === null ? (
          <p>
            Product unavailable.{" "}
            <Link className="underline" to="/#products">
              Browse uniforms
            </Link>
          </p>
        ) : (
          <Skeleton detail />
        )}
      </div>
    );
  const row = product.sizes.find((s) => s.label === size);
  const stock =
    (row?.stock || 0) - (cart.items.find((i) => i.product?._id === id && i.size === size)?.quantity || 0);
  async function add() {
    if (!size) return say("Choose a size first.");
    if (!user) {
      sessionStorage.setItem("returnPath", location.pathname);
      sessionStorage.setItem("size:" + id, size);
      return navigate("/login");
    }
    say("Adding…");
    try {
      await addToCart(id, size, qty);
      added(document.querySelector(".product-photo"));
      say("Added to cart ✓");
      count(1);
    } catch (e) {
      say(e.response?.data?.message || "Could not add item. Try again.");
    }
  }
  const images = gallery(product);
  const photo = <ProductImage key={image} product={{ ...product, images: images.slice(image) }} />;
  return (
    <article className="store-width py-10">
      <nav className="mb-6 text-sm">
        <Link to="/">Home</Link> /{" "}
        <Link to={"/category/" + product.category.toLowerCase().replaceAll(" ", "-")}>
          {product.category}
        </Link>{" "}
        / {product.name}
      </nav>
      <div className="grid gap-10 md:grid-cols-2">
        <section>
          <motion.button
            layoutId={"photo-" + id}
            className="product-photo w-full flex justify-center items-center aspect-[4/5] overflow-hidden bg-navy/5"
            aria-label="Enlarge product"
            onClick={() => zoom.current.showModal()}
          >
            {photo}
          </motion.button>
          <dialog ref={zoom} className="m-auto" aria-label="Product zoom">
            <button className="sticky top-0 btn-primary" onClick={() => zoom.current.close()}>
              Close
            </button>
            <div className="flex justify-center items-center w-[120vw] h-[120vh]">{photo}</div>
          </dialog>
          {images.length > 1 &&
            images.map((src, i) => (
              <button key={src} aria-pressed={image === i} className="p-1 w-20 h-24" onClick={() => show(i)}>
                <img
                  loading="lazy"
                  decoding="async"
                  width="80"
                  height="96"
                  src={imageUrl(src)}
                  alt={"View " + (i + 1)}
                  className="object-cover h-full"
                />
              </button>
            ))}
        </section>
        <section className="space-y-5">
          <p className="section-label">
            {product.school?.name} · {product.gender}
          </p>
          <h1 className="font-display text-4xl">{product.name}</h1>
          <p className="text-xl">₹{product.price}</p>
          <p>{product.description}</p>
          {!images.length && (
            <p className="text-sm">
              AI-generated style reference. Check the current colour, cut and crest with your school before ordering.
            </p>
          )}
          {product.school?.name === "Hyderabad Public School" &&
            ["Shirt", "Trousers", "Sweater"].includes(product.category) && (
              <p className="border-l-2 border-current pl-4">
                The Begumpet uniform guide lists different colours for this item.{" "}
                <a
                  className="underline"
                  href="https://www.hpsbegumpet.org.in/school-uniform-details/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Check school guidance ↗
                </a>
              </p>
            )}
          <div className="flex justify-between items-center">
            <strong>Size</strong>
            <Guide product={product} />
          </div>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button
                type="button"
                className="size-chip border rounded px-3 disabled:opacity-50"
                aria-pressed={s.label === size}
                key={s.label}
                disabled={!s.stock}
                onClick={() => {
                  pick(s.label);
                  count(1);
                  say("");
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          {row && stock < 5 && (
            <p role="status">{stock > 0 ? "Only " + stock + " left" : "No more available"}</p>
          )}
          <div className="buy flex gap-3 items-center">
            <button aria-label="Decrease" onClick={() => count(Math.max(1, qty - 1))}>
              −
            </button>
            {qty}
            <button aria-label="Increase" disabled={qty >= stock} onClick={() => count(qty + 1)}>
              +
            </button>
            <button
              className="btn-primary flex-1"
              disabled={status === "Adding…" || Boolean(row && stock < qty)}
              onClick={add}
            >
              {status === "Added to cart ✓" ? status : "Add to cart"}
            </button>
          </div>
          <p role="status">{status}</p>
          {["colour", "fit", "fabric", "care", "durability"].map(
            (k) =>
              product[k] && (
                <p key={k}>
                  <strong className="capitalize">{k}</strong> · {product[k]}
                </p>
              ),
          )}
          <Link className="underline" to="/help/returns">
            Returns and exchanges
          </Link>
        </section>
      </div>
      {related.length > 0 && (
        <>
          <h2 className="font-display text-3xl my-8">Complete the set</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((p) => (
              <ProductCard product={p} key={p._id} />
            ))}
          </div>
        </>
      )}
    </article>
  );
}

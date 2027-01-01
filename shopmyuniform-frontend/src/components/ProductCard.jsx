import { gallery } from "../catalogImages.mjs";
import { motion } from "framer-motion";
import { useRef, useState } from "react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { added } from "./Motion";
import { Link, useNavigate } from "react-router-dom";
import { Heart } from "./Heart";
import ProductImage, { imageUrl } from "./ProductImage";

export default function ProductCard({ product }) {
  const [error, say] = useState(""),
    [busy, wait] = useState(false),
    dialog = useRef(),
    photo = useRef();
  const { user } = useAuth(),
    { addToCart } = useCart(),
    navigate = useNavigate();
  async function buy(label) {
    if (!user) {
      sessionStorage.setItem("returnPath", "/products/" + product._id);
      sessionStorage.setItem("size:" + product._id, label);
      navigate("/login");
      return;
    }
    wait(true);
    try {
      await addToCart(product._id, label, 1);
      dialog.current.close();
      added(photo.current);
    } catch (e) {
      say(e.response?.data?.message || "Could not add item");
    } finally {
      wait(false);
    }
  }
  const images = gallery(product);
  const inStockSizes = product.sizes?.filter((s) => s.stock > 0).length || 0;

  return (
    <div className="relative grid listing">
      <Heart product={product} />
      <Link
        state={{ preview: product }}
        to={`/products/${product._id}`}
        className="group flex flex-col overflow-hidden rounded-md border border-navy/10 bg-white transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <motion.div
          layoutId={"photo-" + product._id}
          ref={photo}
          className="product-card flex aspect-[4/3] items-center justify-center overflow-hidden bg-cream text-navy/25"
        >
          <ProductImage product={product} />
          {images.length > 1 && (
            <img
              width="480"
              height="600"
              decoding="async"
              className="alternate"
              src={imageUrl(images[1])}
              onError={e => { e.currentTarget.hidden = true; }}
              alt=""
              loading="lazy"
            />
          )}
        </motion.div>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <h3 className="font-display text-base font-semibold leading-snug text-navy-dark group-hover:underline">
            {product.name.startsWith(product.school?.name + " ")
              ? product.name.slice(product.school.name.length + 1)
              : product.name}
          </h3>
          <p className="text-xs text-navy-dark/80">{product.school?.name}</p>
          <div className="mt-auto flex items-center justify-between pt-2">
            <span className="font-semibold text-navy-dark">₹{product.price}</span>
            <span
              className={`badge ${inStockSizes > 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"}`}
            >
              {inStockSizes > 0
                ? `${inStockSizes} ${inStockSizes === 1 ? "size" : "sizes"} in stock`
                : "Out of stock"}
            </span>
          </div>
        </div>
      </Link>
      {inStockSizes > 0 && (
        <button
          className="quick"
          aria-label={"Quick add " + product.name}
          onClick={() => dialog.current.showModal()}
        >
          Quick add +
        </button>
      )}
      <dialog ref={dialog} className="m-auto rounded-lg p-6 max-w-[90vw]" aria-label="Choose a size">
        <button className="float-right underline ml-4" onClick={() => dialog.current.close()}>
          Close
        </button>
        <h3 className="font-display text-xl">{product.name}</h3>
        <p className="py-4">Select a size to add</p>
        <div className="flex gap-2 flex-wrap">
          {product.sizes.map((s) => (
            <button
              key={s.label}
              className="size-chip border p-2"
              disabled={!s.stock || busy}
              onClick={() => buy(s.label)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p role="alert">{error}</p>
      </dialog>
    </div>
  );
}

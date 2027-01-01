import { gallery, exampleImage } from "../catalogImages.mjs";
import api from "../api/axios";
export const imageUrl = (src) => (src?.startsWith("/media/") ? api.defaults.baseURL + src : src);
import { useState } from "react";
import { IconShirt } from "./Icons";

export const accessories = [
  ["Backpacks", 6, "backpack"],
  ["Belts", 0, "belt"],
  ["Socks · 3 pairs", 1, "pack of 3"],
  ["Hair ribbons", 2, "ribbon"],
  ["Caps", 3, "cap"],
  ["ID holders", 4, "holder"],
  ["Handkerchiefs", 5, "handkerchief"],
  ["Lunch bags", 7, "lunch bag"],
  ["Water bottles", 8, "water bottle"],
  ["Socks · 6 pairs", 11, "pack of 6"],
];
export function AccessoryArt({ index }) {
  return (
    <span
      aria-hidden="true"
      className="piece"
      style={{ backgroundPosition: ((index % 4) * 100) / 3 + "% " + Math.floor(index / 4) * 50 + "%" }}
    />
  );
}

export default function ProductImage({ product }) {
  const [failed, setFailed] = useState([]);
  const uploaded = gallery(product).find((src) => !failed.includes(src));
  const url = uploaded || exampleImage(product);
  if (!url || failed.includes(url))
    return (
      <span role="img" aria-label="Image unavailable">
        <IconShirt className="w-14" />
      </span>
    );
  return (
    <img
      width="480"
      height="600"
      decoding="async"
      loading="lazy"
      src={imageUrl(url)}
      alt={uploaded ? product.name : "Illustrative example of " + product.name}
      onError={() => setFailed((old) => [...old, url])}
      className={
        "h-full w-full transition-transform duration-500 " +
        (uploaded ? "object-cover group-hover:scale-105" : "object-cover catalog-example")
      }
    />
  );
}

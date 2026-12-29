import api from "../api/axios";
export const imageUrl = (src) => (src?.startsWith("/media/") ? api.defaults.baseURL + src : src);
import { useState } from "react";
import { IconShirt } from "./Icons";

const categories = [
  "Shirt",
  "Trousers",
  "Skirt",
  "Sweater",
  "Shoes",
  "Pinafore",
  "Tie",
  "Blazer",
  "PE Kit",
  "Accessory",
];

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
  const [failed, setFailed] = useState(false);
  const url = product.images?.[0];
  if (url && !url.startsWith("https://placehold.co/") && !failed) {
    return (
      <img
        width="480"
        height="600"
        decoding="async"
        loading="lazy"
        src={imageUrl(url)}
        alt={product.name}
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
    );
  }
  const i = categories.indexOf(product.category);
  if (product.category === "Accessory") {
    const match = accessories.find(([, , term]) => product.name.toLowerCase().includes(term));
    if (match) return <AccessoryArt index={match[1]} />;
  }
  if (i < 0) return <IconShirt className="w-14" />;
  return (
    <span
      role="img"
      aria-label={product.category + " category illustration"}
      className="aspect-square h-[78%] bg-no-repeat mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
      style={{
        backgroundImage: "url(/categories.webp)",
        backgroundSize: "500% 200%",
        backgroundPosition: (i % 5) * 25 + "% " + (i < 5 ? 0 : 100) + "%",
      }}
    />
  );
}

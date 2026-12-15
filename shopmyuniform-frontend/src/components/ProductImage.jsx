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

export default function ProductImage({ product }) {
  const [failed, setFailed] = useState(false);
  const url = product.images?.[0];
  if (url && !url.startsWith("https://placehold.co/") && !failed) {
    return (
      <img
        loading="lazy"
        src={url}
        alt={product.name}
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
    );
  }
  const i = categories.indexOf(product.category);
  if (i < 0 || product.category === "Accessory") return <IconShirt className="w-14" />;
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

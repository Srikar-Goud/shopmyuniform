import { readFile, writeFile, mkdir } from "node:fs/promises";
import { topics } from "../src/pages/topics.mjs";
import { loadEnv } from "vite";
const env = loadEnv("production", process.cwd(), "VITE_");
const host = new URL(env.VITE_SITE_URL || "https://shopmyuniform1.vercel.app").origin;
const api = env.VITE_API_URL;
const base = await readFile("dist/index.html", "utf8");
// Non-public routes should never flash the home campaign while React starts.
await writeFile("dist/app.html", base.replace("</head>", '<meta name="robots" content="noindex"></head>'));
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const pages = [],
  products = [];
const categories = [
  "Shirt",
  "Trousers",
  "Skirt",
  "Pinafore",
  "Tie",
  "Sweater",
  "Blazer",
  "Shoes",
  "PE Kit",
  "Accessory",
];
const slug = (c) => "/category/" + c.toLowerCase().replaceAll(" ", "-");
if (api) {
  try {
    let cursor = "";
    const signal = AbortSignal.timeout(50000);
    do {
      const response = await fetch(api + "/products?limit=100&cursor=" + encodeURIComponent(cursor), {
        signal,
      });
      if (!response.ok) throw new Error("Catalog unavailable");
      const data = await response.json();
      products.push(...data.products.filter((p) => /^[a-f0-9]{24}$/.test(p._id)));
      cursor = data.nextCursor;
    } while (cursor && products.length < 10000);
  } catch {
    console.warn(
      "Catalog snapshot unavailable or incomplete. Rebuild with a healthy VITE_API_URL for all product pages.",
    );
  }
}
// Public, read-only hints for the interval before live prices and stock arrive.
await writeFile(
  "dist/catalog-preview.json",
  JSON.stringify(
    products.slice(0, 500).map(({ _id, name, category, school, colour, images }) => ({
      _id,
      name,
      category,
      school: school && { _id: school._id, name: school.name },
      colour,
      images: images
        ?.filter((url) => url.startsWith("https://") && !url.includes("placehold.co"))
        .slice(0, 1),
    })),
  ),
);
async function page(path, name, description, content, product, cover) {
  const url = host + path;
  const title = escape(name + " · ShopMyUniform");
  const desc = escape(description.slice(0, 160));
  const uploaded = product?.images?.find((i) => i.startsWith("/media/"));
  const photo = uploaded
    ? api + uploaded
    : product?.images?.find((i) => i.startsWith("https://") && !i.includes("placehold.co"));
  const json = product
    ? JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Product",
        name,
        description,
        image: photo,
        sku: product._id,
        offers: {
          "@type": "Offer",
          url,
          priceCurrency: "INR",
          price: product.price,
          availability:
            "https://schema.org/" + (product.sizes.some((s) => s.stock > 0) ? "InStock" : "OutOfStock"),
        },
      }).replaceAll("<", "\\u003c")
    : "";
  const head =
    "<title>" +
    title +
    '</title><meta name="description" content="' +
    desc +
    '"><link rel="canonical" href="' +
    url +
    '"><meta property="og:title" content="' +
    title +
    '"><meta property="og:description" content="' +
    desc +
    '"><meta property="og:url" content="' +
    url +
    '"><meta property="og:image" content="' +
    escape(photo || host + (cover || "/academy.webp")) +
    '">' +
    (json ? '<script type="application/ld+json">' + json + "</script>" : "");
  const hero =
    '<div class="store-header"><div class="store-width"><a class="wordmark" href="/">ShopMyUniform</a></div></div><section class="campaign"><div class="scene"><div class="photo current"><img width="1536" height="1024" src="/academy.webp" srcset="/academy-small.webp 820w, /academy.webp 1922w" sizes="100vw" alt="Students wearing school uniforms" fetchpriority="high"></div></div><div class="store-width stage"><div class="message"><div class="kicker">The school collection</div><h1>Schoolwear,<br><em>redefined.</em></h1><p>Premium uniforms and everyday essentials, tailored to your school.</p></div></div></section>';
  const fallback =
    (path === "/" ? hero : "") +
    '<main class="store-width py-10"><a href="/">ShopMyUniform</a><h1 class="font-display text-4xl">' +
    escape(name) +
    "</h1><p>" +
    desc +
    "</p>" +
    content +
    "</main>";
  const folder = "dist" + path;
  await mkdir(folder, { recursive: true });
  await writeFile(
    folder + "/index.html",
    base
      .replace(
        "</head>",
        () =>
          (path === "/"
            ? '<link rel="preload" as="image" href="/academy.webp" imagesrcset="/academy-small.webp 820w, /academy.webp 1922w" imagesizes="100vw" fetchpriority="high"/>'
            : path === "/hero"
              ? '<link rel="preload" as="image" href="/school-morning.webp" fetchpriority="high">'
              : "") + "</head>",
      )
      .replace("<title>ShopMyUniform</title>", () => head)
      .replace('<div id="root"></div>', () => '<div id="root">' + fallback + "</div>"),
  );
  pages.push(url);
}
const cards = (items) =>
  items
    .map((p) => '<p><a href="/products/' + p._id + '">' + escape(p.name) + " · ₹" + p.price + "</a></p>")
    .join("");
await page(
  "/",
  "Schoolwear, redefined",
  "Find uniforms, sportswear, shoes and accessories by school. Explore size guides and shop school essentials.",
  categories.map((c) => '<a href="' + slug(c) + '">' + c + "</a> ").join("") + cards(products.slice(0, 12)),
);
await page(
  "/hero",
  "The school lookbook",
  "Explore everyday uniforms, PE kits and blazers.",
  '<a href="/">Shop uniforms</a>',
);
await page(
  "/shop",
  "Shop uniforms",
  "Browse school uniforms and accessories by campus, category, price and size.",
  cards(products.slice(0, 12)),
);
for (const [topic, [title, image, lead, sections]] of Object.entries(topics)) {
  await page(
    "/help/" + topic,
    title,
    lead,
    sections.map(([label, copy]) => "<h2>" + escape(label) + "</h2><p>" + escape(copy) + "</p>").join(""),
    null,
    "/" + image + ".webp",
  );
}
for (const c of categories)
  await page(
    slug(c),
    c,
    "Browse school uniforms and essentials by category and school. Compare available sizes and prices.",
    cards(products.filter((p) => p.category === c)),
  );
for (const p of products)
  await page(
    "/products/" + p._id,
    p.name,
    p.description || p.name,
    "<p>₹" + p.price + '</p><a href="' + slug(p.category) + '">' + escape(p.category) + "</a>",
    p,
  );
await writeFile(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages.map((p) => "<url><loc>" + escape(p) + "</loc></url>").join("") +
    "</urlset>",
);
await writeFile(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /orders\nDisallow: /profile\nSitemap: " +
    host +
    "/sitemap.xml\n",
);
console.log("Static pages", pages.length);

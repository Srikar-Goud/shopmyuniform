import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { topics } from "../src/pages/topics.mjs";

const read = (path) => readFile("dist/" + path, "utf8");
const sitemap = await read("sitemap.xml");
const links = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
assert.equal(new Set(links).size, links.length, "Duplicate sitemap entries");
for (const [route, title] of Object.entries({
  shop: "Shop uniforms",
  hero: "The school lookbook",
  "category/shirt": "Shirt",
  ...Object.fromEntries(Object.entries(topics).map(([key, [name]]) => ["help/" + key, name])),
})) {
  const html = await read(route + "/index.html");
  assert.ok(links.includes("/" + route), route + " missing in sitemap");
  assert.ok(
    html.includes("<title>" + title.replaceAll("&", "&amp;") + " · ShopMyUniform</title>"),
    route + " incorrect title",
  );
  assert.ok(!html.includes('rel="preload" as="image" href="/academy.webp"'), route + " preloads home hero");
}
assert.match(await read("index.html"), /rel="preload" as="image" href="\/academy.webp"/);
const previews = JSON.parse(await read("catalog-preview.json"));
for (const row of previews) {
  assert.ok(links.includes("/products/" + row._id));
  assert.ok(
    Object.keys(row).every((k) => ["_id", "name", "category", "images", "school", "colour"].includes(k)),
  );
  assert.ok(Object.keys(row.school || {}).every((k) => ["_id", "name"].includes(k)));
}
console.log("Verified", links.length, "routes and", previews.length, "public previews");

import { exampleImage, gallery } from "../src/catalogImages.mjs";
import { access } from "node:fs/promises";
const cases = [
  ["Shirt", "Blue Oxford Shirt", "wear1"],
  ["PE Kit", "Sports Shorts", "gear15"],
  ["Accessory", "School Socks - Pack of 6", "gear9"],
  ["Shoes", "Velcro School Shoes", "gear11"],
  ["Skirt", "Grey Pleated Skirt", "lower5"],
  ["Tie", "Green House Tie", "wear14"],
];
for (const [category, name, key] of cases) {
  const src = exampleImage({ category, name });
  assert.equal(src, "/catalog/" + key + ".webp");
  await access("dist" + src);
}
assert.deepEqual(gallery({images: ["https://placehold.co/600", "/media/abc"]}), ["/media/abc"]);
for (const item of previews) {
  const src = exampleImage(item);
  if (src) await access("dist" + src);
}

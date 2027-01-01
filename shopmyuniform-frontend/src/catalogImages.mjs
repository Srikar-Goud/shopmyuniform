// These local images are examples only. Never add them to the merchant gallery.
const rules = {
  Shirt: [
    ["khaki", "wear3"],
    ["blue", "wear1"],
    ["full|long|winter|formal", "wear2"],
    ["white|half|junior", "wear0"],
  ],
  Trousers: [
    ["khaki", "lower3"],
    ["black", "lower2"],
    ["gr[ae]y", "lower1"],
    ["navy", "lower0"],
  ],
  Skirt: [
    ["check|plaid", "lower6"],
    ["gr[ae]y", "lower5"],
    ["navy", "lower4"],
  ],
  Pinafore: [
    ["olive", "lower10"],
    ["gr[ae]y", "lower9"],
    ["navy", "lower8"],
    ["check|plaid", "lower11"],
  ],
  Blazer: [
    ["maroon", "wear5"],
    ["navy", "wear4"],
    ["crest|junior", "wear7"],
    ["winter", "wear6"],
  ],
  Sweater: [
    ["zip", "wear11"],
    ["navy", "wear9"],
    ["gr[ae]y", "wear10"],
    ["maroon", "wear8"],
  ],
  Tie: [
    ["maroon", "wear13"],
    ["green", "wear14"],
    ["red", "wear15"],
    ["blue", "wear12"],
  ],
  Shoes: [
    ["velcro|junior", "gear11"],
    ["loafer|lightweight|comfort", "gear13"],
    ["mary jane", "gear12"],
  ],
  "PE Kit": [
    ["track pants", "gear14"],
    ["shorts", "gear15"],
    ["tracksuit", "lower12"],
    ["jersey|house", "lower15"],
    ["senior", "lower13"],
  ],
  Accessory: [
    ["backpack", "gear0"],
    ["lunch", "gear1"],
    ["bottle", "gear2"],
    ["cap", "gear3"],
    ["belt", "gear4"],
    ["handkerchief", "gear5"],
    ["holder|lanyard", "gear6"],
    ["ribbon", "gear7"],
    ["socks.*6", "gear9"],
    ["socks", "gear8"],
  ],
};
const choices = {
  Shirt: ["wear0", "wear2"],
  Trousers: ["lower0", "lower1", "lower2"],
  Skirt: ["lower4", "lower5", "lower7"],
  Pinafore: ["lower8", "lower9", "lower11"],
  Blazer: ["wear4", "wear6", "wear7"],
  Sweater: ["wear8", "wear9", "wear10"],
  Tie: ["wear12", "wear13", "wear14"],
  Shoes: ["gear10"],
  "PE Kit": ["lower14"],
};
export function exampleImage(product) {
  const { category, name, colour, school } = product;
  if (!Object.hasOwn(rules, category)) return;
  const item = (colour || "") + " " + name.replace(school?.name || "", "");
  let key = rules[category].find(([pattern]) => new RegExp(pattern, "i").test(item))?.[1];
  if (!key && choices[category]) {
    const group = choices[category];
    const index = Array.from(item).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    key = group[index % group.length];
  }
  return key && "/catalog/" + key + ".webp";
}
export function gallery(product) {
  return (product.images || []).filter((src) => src && !/^https?:\/\/placehold\.co(?:\/|$)/i.test(src));
}

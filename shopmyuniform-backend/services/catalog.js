// The database still holds legacy seed URLs. Never request them or let them
// mask a later staff upload. Keep merchandise images distinct from examples.
export function publicProduct(product) {
  return {
    ...product,
    images: (product.images || []).filter(
      (src) => typeof src === "string" && src && !/^https?:\/\/placehold\.co(?:\/|$)/i.test(src),
    ),
  };
}

// Round robin within a bounded window, preferring different campuses per round.
const order = [
  "Shirt",
  "Trousers",
  "Pinafore",
  "Blazer",
  "Skirt",
  "Sweater",
  "Tie",
  "Shoes",
  "PE Kit",
  "Accessory",
];
export function featured(rows) {
  const groups = new Map(order.map((name) => [name, []]));
  for (const row of rows) {
    if (!groups.has(row.category)) groups.set(row.category, []);
    groups.get(row.category).push(row);
  }
  const result = [];
  while (result.length < rows.length) {
    const seen = new Set();
    for (const group of groups.values()) {
      if (!group.length) continue;
      const next = group.findIndex((row) => !seen.has(String(row.school?._id)));
      const [item] = group.splice(Math.max(0, next), 1);
      seen.add(String(item.school?._id));
      result.push(item);
    }
  }
  return result;
}

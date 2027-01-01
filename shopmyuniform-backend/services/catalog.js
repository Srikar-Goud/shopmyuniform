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

// Round robin within a bounded window, preserving newest first per category.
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
  for (let i = 0; result.length < rows.length; i++) {
    for (const group of groups.values()) if (i < group.length) result.push(group[i]);
  }
  return result;
}

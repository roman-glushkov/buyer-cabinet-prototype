import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const cartPath = resolve("src/data/cart.json");
const orderPath = resolve("src/data/order.json");

const cart = JSON.parse(readFileSync(cartPath, "utf8"));
const order = JSON.parse(readFileSync(orderPath, "utf8"));

const items = cart.items.map((item) => {
  if (item.status !== "matched" || item.unitPriceKopecks == null) {
    return { ...item, lineTotalKopecks: null };
  }
  return { ...item, lineTotalKopecks: item.quantity * item.unitPriceKopecks };
});

const totalKopecks = items
  .filter((i) => i.status === "matched" && i.lineTotalKopecks != null)
  .reduce((sum, i) => sum + i.lineTotalKopecks, 0);

const matchedCount = items.filter((i) => i.status === "matched").length;

const nextOrder = {
  ...order,
  number: cart.orderNumber,
  paymentStatus: cart.paymentStatus,
  processedCount: matchedCount,
  totalCount: items.length,
  currency: "RUB",
  totalKopecks,
  items,
};

writeFileSync(orderPath, JSON.stringify(nextOrder, null, 2) + "\n", "utf8");
console.log(
  `Synced order.json: ${matchedCount}/${items.length} items, total ${
    totalKopecks / 100
  } RUB`
);

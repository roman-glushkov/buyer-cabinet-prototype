import express from "express";
import { readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const cartPath = path.join(projectRoot, "src/data/cart.json");
const orderPath = path.join(projectRoot, "src/data/order.json");
const port = Number(process.env.PORT ?? 3001);
const app = express();

app.use(express.json({ limit: "256kb" }));

let writeQueue = Promise.resolve();

function serialiseWrite(task) {
  const next = writeQueue.then(task);
  writeQueue = next.catch(() => undefined);
  return next;
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, "utf8"));
}

function cleanItem(raw, fallbackId) {
  const quantity = Number(raw.quantity ?? 1);
  const price = raw.unitPriceKopecks;
  return {
    id: Number.isInteger(Number(raw.id)) ? Number(raw.id) : fallbackId,
    clientName: String(raw.clientName ?? "Новая позиция"),
    supplierName: typeof raw.supplierName === "string" ? raw.supplierName : null,
    supplierSku: typeof raw.supplierSku === "string" ? raw.supplierSku : null,
    quantity,
    unit: String(raw.unit ?? "шт."),
    unitPriceKopecks:
      typeof price === "number" && Number.isFinite(price) && price >= 0
        ? Math.round(price)
        : null,
    shippingEta: typeof raw.shippingEta === "string" ? raw.shippingEta : null,
    status: raw.status === "matched" ? "matched" : "pending",
  };
}

function cleanCart(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) {
    throw new Error("Некорректный формат корзины");
  }

  const items = raw.items
    .filter((item) => item && typeof item === "object")
    .map((item, index) => cleanItem(item, index + 1))
    .filter((item) => Number.isFinite(item.quantity) && item.quantity > 0);

  const ids = new Set();
  for (const item of items) {
    if (!Number.isInteger(item.id) || ids.has(item.id)) {
      throw new Error(`Некорректный или повторяющийся id позиции: ${item.id}`);
    }
    ids.add(item.id);
  }

  return {
    orderNumber: String(raw.orderNumber ?? "853933"),
    currency: "RUB",
    paymentStatus: raw.paymentStatus === "paid" ? "paid" : "unpaid",
    items,
  };
}

function buildOrder(cart, header) {
  const items = cart.items.map((item) => {
    const lineTotalKopecks =
      item.status === "matched" && item.unitPriceKopecks !== null
        ? Math.round(item.quantity * item.unitPriceKopecks)
        : null;
    return { ...item, lineTotalKopecks };
  });

  return {
    ...header,
    number: cart.orderNumber,
    paymentStatus: cart.paymentStatus,
    processedCount: items.filter((item) => item.status === "matched").length,
    totalCount: items.length,
    currency: "RUB",
    totalKopecks: items.reduce(
      (total, item) => total + (item.lineTotalKopecks ?? 0),
      0
    ),
    items,
  };
}

async function readCart() {
  return cleanCart(await readJson(cartPath));
}

async function readOrderHeader() {
  // order.json intentionally stores only payer, invoice and processingNote.
  return readJson(orderPath);
}

async function writeCart(cart) {
  const temporaryPath = `${cartPath}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(cart, null, 2)}\n`, "utf8");
  await rename(temporaryPath, cartPath);
}

async function respondWithCurrentOrder(res, cart, status = 200) {
  const header = await readOrderHeader();
  res.status(status).json({ cart, order: buildOrder(cart, header) });
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "buyer-cart-api" });
});

app.get("/api/cart", async (_req, res, next) => {
  try {
    const cart = await readCart();
    await respondWithCurrentOrder(res, cart);
  } catch (error) {
    next(error);
  }
});

app.patch("/api/cart/items/:id", async (req, res, next) => {
  try {
    await serialiseWrite(async () => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) return res.status(400).json({ error: "Некорректный id" });

      const cart = await readCart();
      const index = cart.items.findIndex((item) => item.id === id);
      if (index < 0) return res.status(404).json({ error: "Позиция не найдена" });

      const patch = req.body ?? {};
      if (Object.hasOwn(patch, "quantity")) {
        const quantity = Number(patch.quantity);
        if (!Number.isFinite(quantity)) {
          return res.status(400).json({ error: "Количество должно быть числом" });
        }
        if (quantity <= 0) {
          cart.items.splice(index, 1);
          await writeCart(cart);
          return respondWithCurrentOrder(res, cart);
        }
        cart.items[index].quantity = quantity;
      }

      if (Object.hasOwn(patch, "unitPriceKopecks")) {
        const price = patch.unitPriceKopecks;
        if (price !== null && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
          return res.status(400).json({ error: "Цена должна быть неотрицательной или null" });
        }
        cart.items[index].unitPriceKopecks =
          price === null ? null : Math.round(Number(price));
      }

      if (Object.hasOwn(patch, "status")) {
        if (patch.status !== "matched" && patch.status !== "pending") {
          return res.status(400).json({ error: "Недопустимый статус позиции" });
        }
        cart.items[index].status = patch.status;
      }

      await writeCart(cart);
      await respondWithCurrentOrder(res, cart);
    });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/cart/items/:id", async (req, res, next) => {
  try {
    await serialiseWrite(async () => {
      const id = Number(req.params.id);
      const cart = await readCart();
      const nextItems = cart.items.filter((item) => item.id !== id);
      if (nextItems.length === cart.items.length) {
        return res.status(404).json({ error: "Позиция не найдена" });
      }
      cart.items = nextItems;
      await writeCart(cart);
      await respondWithCurrentOrder(res, cart);
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/cart/items", async (req, res, next) => {
  try {
    await serialiseWrite(async () => {
      const cart = await readCart();
      const requested = req.body && typeof req.body === "object" ? req.body : {};
      const usedIds = new Set(cart.items.map((item) => item.id));
      let id = Number(requested.id);
      if (!Number.isInteger(id) || usedIds.has(id)) {
        id = Math.max(0, ...usedIds) + 1;
      }
      const item = cleanItem({ ...requested, id }, id);
      if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
        return res.status(400).json({ error: "Количество должно быть больше нуля" });
      }
      cart.items.push(item);
      await writeCart(cart);
      await respondWithCurrentOrder(res, cart, 201);
    });
  } catch (error) {
    next(error);
  }
});

// Reset/snapshot endpoint used by the demo reset button.
app.put("/api/cart", async (req, res, next) => {
  try {
    await serialiseWrite(async () => {
      const cart = cleanCart(req.body);
      await writeCart(cart);
      await respondWithCurrentOrder(res, cart);
    });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: error instanceof Error ? error.message : "Внутренняя ошибка" });
});

app.listen(port, () => {
  console.log(`Buyer cart API listening on http://localhost:${port}`);
});

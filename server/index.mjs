import express from "express";
import { readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const cartPath = path.join(projectRoot, "src/data/cart.json");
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
  const hasOffer =
    raw.status === "matched" &&
    typeof raw.supplierName === "string" &&
    raw.supplierName.trim().length > 0 &&
    typeof price === "number" &&
    Number.isFinite(price) &&
    price >= 0;

  return {
    id: Number.isInteger(Number(raw.id)) ? Number(raw.id) : fallbackId,
    clientName: String(raw.clientName ?? "Новая позиция"),
    supplierName: hasOffer ? raw.supplierName : null,
    supplierSku:
      hasOffer && typeof raw.supplierSku === "string" ? raw.supplierSku : null,
    quantity,
    unit: String(raw.unit ?? "шт."),
    unitPriceKopecks: hasOffer ? Math.round(price) : null,
    shippingEta:
      hasOffer && typeof raw.shippingEta === "string" ? raw.shippingEta : null,
    status: hasOffer ? "matched" : "pending",
  };
}

function cleanCart(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) {
    throw new Error("Некорректный формат корзины");
  }

  const items = raw.items
    .filter((item) => item && typeof item === "object")
    .map((item, index) => cleanItem(item, index + 1))
    .filter((item) => Number.isSafeInteger(item.quantity) && item.quantity > 0);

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

async function readCart() {
  return cleanCart(await readJson(cartPath));
}

async function writeCart(cart) {
  const temporaryPath = `${cartPath}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(cart, null, 2)}\n`, "utf8");
  await rename(temporaryPath, cartPath);
}

function respondWithCart(res, cart, status = 200) {
  res.status(status).json({ cart });
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "buyer-cart-api" });
});

app.get("/api/cart", async (_req, res, next) => {
  try {
    const cart = await readCart();
    return respondWithCart(res, cart);
  } catch (error) {
    next(error);
  }
});

app.patch("/api/cart/items/:id", async (req, res, next) => {
  try {
    await serialiseWrite(async () => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id))
        return res.status(400).json({ error: "Некорректный id" });

      const cart = await readCart();
      const index = cart.items.findIndex((item) => item.id === id);
      if (index < 0)
        return res.status(404).json({ error: "Позиция не найдена" });

      const patch = req.body ?? {};
      const unsupportedFields = Object.keys(patch).filter(
        (field) => field !== "quantity"
      );
      if (unsupportedFields.length > 0) {
        return res.status(400).json({
          error: "В кабинете покупателя можно менять только количество.",
        });
      }
      if (!Object.hasOwn(patch, "quantity")) {
        return res.status(400).json({ error: "Укажите новое количество." });
      }

      const quantity = Number(patch.quantity);
      if (!Number.isSafeInteger(quantity)) {
        return res.status(400).json({
          error: "Количество должно быть целым числом.",
        });
      }
      if (quantity <= 0) {
        cart.items.splice(index, 1);
        await writeCart(cart);
        return respondWithCart(res, cart);
      }

      cart.items[index].quantity = quantity;
      await writeCart(cart);
      return respondWithCart(res, cart);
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
      return respondWithCart(res, cart);
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/cart/items", async (req, res, next) => {
  try {
    await serialiseWrite(async () => {
      const cart = await readCart();
      const requested =
        req.body && typeof req.body === "object" ? req.body : {};
      const usedIds = new Set(cart.items.map((item) => item.id));
      let id = Number(requested.id);
      if (!Number.isInteger(id) || usedIds.has(id)) {
        id = Math.max(0, ...usedIds) + 1;
      }
      const item = cleanItem(
        {
          ...requested,
          id,
          supplierName: null,
          supplierSku: null,
          unitPriceKopecks: null,
          shippingEta: null,
          status: "pending",
        },
        id
      );
      if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
        return res
          .status(400)
          .json({ error: "Количество должно быть больше нуля" });
      }
      cart.items.push(item);
      await writeCart(cart);
      return respondWithCart(res, cart, 201);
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
      return respondWithCart(res, cart);
    });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res
    .status(500)
    .json({
      error: error instanceof Error ? error.message : "Внутренняя ошибка",
    });
});

app.listen(port, () => {
  console.log(`Buyer cart API listening on http://localhost:${port}`);
});

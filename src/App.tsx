import { useEffect, useRef, useState } from "react";
import type { Cart, CartItem, Order, OrderHeader, PaymentStatus } from "./types";
import initialCartData from "./data/cart.json";
import resetCartData from "./data/cart.initial.json";
import orderData from "./data/order.json";
import { Layout, type Route } from "./components/Layout";
import { OrderPage } from "./pages/OrderPage";
import { ItemsPage } from "./pages/ItemsPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { buildOrder, getOrderStats } from "./lib/order";

const ROUTES: Route[] = ["order", "items", "documents"];
const STORAGE_KEY = "buyer-cabinet-cart-v1";
const CART_API_ENABLED = import.meta.env.VITE_USE_CART_API === "true";
const INITIAL_CART = initialCartData as Cart;
const RESET_CART = resetCartData as Cart;
const ORDER_HEADER = orderData as OrderHeader;

type ApiMethod = "POST" | "PATCH" | "DELETE" | "PUT";

function parseHash(): Route {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return (ROUTES as string[]).includes(hash) ? (hash as Route) : "order";
}

function normaliseCart(value: unknown): Cart | null {
  if (!value || typeof value !== "object") return null;

  const source = value as Record<string, unknown>;
  if (
    typeof source.orderNumber !== "string" ||
    !Array.isArray(source.items) ||
    (source.paymentStatus !== "paid" && source.paymentStatus !== "unpaid")
  ) {
    return null;
  }

  const items: CartItem[] = source.items
    .filter((entry): entry is Record<string, unknown> =>
      Boolean(entry && typeof entry === "object")
    )
    .map((entry): CartItem => ({
      id: Number(entry.id),
      clientName: String(entry.clientName ?? "Новая позиция"),
      supplierName:
        typeof entry.supplierName === "string" ? entry.supplierName : null,
      supplierSku:
        typeof entry.supplierSku === "string" ? entry.supplierSku : null,
      quantity: Number(entry.quantity ?? 1),
      unit: String(entry.unit ?? "шт."),
      unitPriceKopecks:
        typeof entry.unitPriceKopecks === "number" &&
        Number.isFinite(entry.unitPriceKopecks) &&
        entry.unitPriceKopecks >= 0
          ? Math.round(entry.unitPriceKopecks)
          : null,
      shippingEta:
        typeof entry.shippingEta === "string" ? entry.shippingEta : null,
      status: entry.status === "matched" ? "matched" : "pending",
    }))
    .filter(
      (item) =>
        Number.isInteger(item.id) &&
        Number.isFinite(item.quantity) &&
        item.quantity > 0
    );

  return {
    orderNumber: source.orderNumber,
    paymentStatus: source.paymentStatus as PaymentStatus,
    currency: "RUB",
    items,
  };
}

function cloneCart(cart: Cart): Cart {
  return JSON.parse(JSON.stringify(cart)) as Cart;
}

function readStoredCart(): Cart | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    return normaliseCart(JSON.parse(stored));
  } catch (error) {
    console.warn("Не удалось прочитать корзину из localStorage:", error);
    return null;
  }
}

function readInitialCart(): Cart {
  return readStoredCart() ?? cloneCart(INITIAL_CART);
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash());
  const [cart, setCart] = useState<Cart>(readInitialCart);
  const apiQueue = useRef<Promise<void>>(Promise.resolve());
  const localChangesMade = useRef(false);
  const hadLocalCartOnLoad = useRef(readStoredCart() !== null);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!CART_API_ENABLED) return;

    let cancelled = false;
    const bootstrap = apiQueue.current.then(async () => {
      const response = await fetch("/api/cart");
      if (!response.ok) throw new Error(`API ответил ${response.status}`);
      const payload = (await response.json()) as { cart?: unknown };
      const serverCart = normaliseCart(payload.cart);
      if (!serverCart) throw new Error("API вернул некорректную корзину");

      if (cancelled) return;

      if (hadLocalCartOnLoad.current) {
        // localStorage — источник истины для этого браузера; синхронизируем его на сервер.
        const localCart = readStoredCart();
        if (localCart) {
          const syncResponse = await fetch("/api/cart", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(localCart),
          });
          if (!syncResponse.ok) {
            throw new Error(`Не удалось синхронизировать localStorage: ${syncResponse.status}`);
          }
        }
      } else if (!localChangesMade.current) {
        commitCart(serverCart);
      } else {
        const newestLocalCart = readStoredCart();
        if (newestLocalCart) {
          const syncResponse = await fetch("/api/cart", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(newestLocalCart),
          });
          if (!syncResponse.ok) {
            throw new Error(`Не удалось синхронизировать локальные изменения: ${syncResponse.status}`);
          }
        }
      }
    });
    apiQueue.current = bootstrap.catch((error) => {
      // API необязателен: при ошибке остаёмся на локальном JSON/localStorage.
      console.warn(
        "Cart API недоступен, используется локальная корзина:",
        error
      );
    });

    return () => {
      cancelled = true;
    };
    // commitCart намеренно не входит в зависимости: на старте нужна одна загрузка.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigate = (next: Route) => {
    if (window.location.hash !== `#/${next}`) {
      window.location.hash = `#/${next}`;
    } else {
      setRoute(next);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  function queueApiMutation(
    path: string,
    method: ApiMethod,
    body?: unknown
  ) {
    if (!CART_API_ENABLED) return;

    // Последовательная отправка защищает от перестановки быстрых кликов +/−.
    apiQueue.current = apiQueue.current
      .then(async () => {
        const response = await fetch(path, {
          method,
          headers: body ? { "Content-Type": "application/json" } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        });
        if (!response.ok) {
          const detail = await response.text();
          throw new Error(detail || `API ответил ${response.status}`);
        }
      })
      .catch((error) => {
        // Локальные изменения уже сохранены и не откатываются при сбое сервера.
        console.warn("Не удалось синхронизировать корзину с API:", error);
      });
  }

  function commitCart(nextCart: Cart) {
    localChangesMade.current = true;
    setCart(nextCart);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCart));
    } catch (error) {
      console.warn("Не удалось сохранить корзину в localStorage:", error);
    }
  }

  function changeQuantity(id: number, quantity: number) {
    if (!Number.isFinite(quantity) || quantity <= 0) {
      removeItem(id);
      return;
    }

    const nextCart = {
      ...cart,
      items: cart.items.map((item) =>
        item.id === id ? { ...item, quantity } : item
      ),
    };
    commitCart(nextCart);
    queueApiMutation(`/api/cart/items/${id}`, "PATCH", { quantity });
  }

  function changePrice(id: number, unitPriceKopecks: number | null) {
    const nextCart = {
      ...cart,
      items: cart.items.map((item) =>
        item.id === id ? { ...item, unitPriceKopecks } : item
      ),
    };
    commitCart(nextCart);
    queueApiMutation(`/api/cart/items/${id}`, "PATCH", { unitPriceKopecks });
  }

  function removeItem(id: number) {
    const nextCart = {
      ...cart,
      items: cart.items.filter((item) => item.id !== id),
    };
    commitCart(nextCart);
    queueApiMutation(`/api/cart/items/${id}`, "DELETE");
  }

  function addItem() {
    const nextId = Math.max(0, ...cart.items.map((item) => item.id)) + 1;
    const newItem: CartItem = {
      id: nextId,
      clientName: `Новая позиция ${nextId} (демо)`,
      supplierName: null,
      supplierSku: null,
      quantity: 1,
      unit: "шт.",
      unitPriceKopecks: null,
      shippingEta: null,
      status: "pending",
    };

    commitCart({ ...cart, items: [...cart.items, newItem] });
    queueApiMutation("/api/cart/items", "POST", newItem);
  }

  function resetCart() {
    const nextCart = cloneCart(RESET_CART);
    commitCart(nextCart);
    // Дополнительный PUT используется только для необязательной файловой синхронизации.
    queueApiMutation("/api/cart", "PUT", nextCart);
  }

  const order: Order = buildOrder(cart, ORDER_HEADER);
  const { matchedCount, progressPercent, isPaid } = getOrderStats(order);

  return (
    <Layout route={route} onNavigate={navigate}>
      {route === "order" && (
        <OrderPage
          order={order}
          matchedCount={matchedCount}
          progressPercent={progressPercent}
          isPaid={isPaid}
        />
      )}
      {route === "items" && (
        <ItemsPage
          order={order}
          matchedCount={matchedCount}
          progressPercent={progressPercent}
          onQuantityChange={changeQuantity}
          onPriceChange={changePrice}
          onRemoveItem={removeItem}
          onAddItem={addItem}
          onReset={resetCart}
        />
      )}
      {route === "documents" && <DocumentsPage order={order} />}
    </Layout>
  );
}

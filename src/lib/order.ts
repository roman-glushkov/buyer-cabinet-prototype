import cartData from "../data/cart.json";
import orderMeta from "../data/order.json";
import type { Order, OrderItem } from "../types";

export const CURRENT_STAGE = 1; // «Подбор товаров»

export const workflow = [
  {
    title: "Заявка получена",
    description:
      "Заявка зарегистрирована. Состав проверен и передан специалисту.",
    icon: "clipboard" as const,
  },
  {
    title: "Подбор товаров",
    description:
      "Подбираем товары поставщиков и проверяем наличие. Уже готовы 9 из 10 позиций.",
    icon: "search" as const,
  },
  {
    title: "Предложение готово",
    description:
      "Сформировано предложение по подобранным позициям. Осталась одна позиция.",
    icon: "package" as const,
  },
  {
    title: "Счёт выставлен",
    description:
      "Документ подготовлен. Его можно скачать в разделе «Документы».",
    icon: "receipt" as const,
  },
];

type CartItem = Omit<OrderItem, "lineTotalKopecks">;

/**
 * Пересчитывает заявку из корзины:
 * - lineTotalKopecks = quantity * unitPriceKopecks (только для matched)
 * - totalKopecks = сумма lineTotalKopecks по matched
 * - processedCount / totalCount
 * - paymentStatus
 */
export function buildOrder(): Order {
  const cartItems = (cartData.items as CartItem[]).map<OrderItem>((item) => {
    if (item.status !== "matched" || item.unitPriceKopecks == null) {
      return { ...item, lineTotalKopecks: null };
    }
    return {
      ...item,
      lineTotalKopecks: item.quantity * item.unitPriceKopecks,
    };
  });

  const matched = cartItems.filter(
    (item) => item.status === "matched" && item.lineTotalKopecks != null
  );
  const totalKopecks = matched.reduce(
    (sum, item) => sum + (item.lineTotalKopecks ?? 0),
    0
  );

  return {
    number: cartData.orderNumber,
    paymentStatus: cartData.paymentStatus as "paid" | "unpaid",
    processedCount: matched.length,
    totalCount: cartItems.length,
    currency: "RUB",
    totalKopecks,
    payer: orderMeta.payer,
    invoice: orderMeta.invoice,
    items: cartItems,
    processingNote: orderMeta.processingNote,
  };
}

export function getOrderStats(order: Order) {
  const matched = order.items.filter((item) => item.status === "matched");
  const pending = order.items.filter((item) => item.status === "pending");
  return {
    matched,
    pending,
    matchedCount: matched.length,
    pendingCount: pending.length,
    progressPercent: Math.round((matched.length / order.totalCount) * 100),
    isPaid: order.paymentStatus === "paid",
  };
}

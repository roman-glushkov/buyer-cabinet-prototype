import orderMeta from "../data/order.json";
import type { Cart, ItemStatus, Order, OrderHeader, OrderItem } from "../types";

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
      "Подбираем товары поставщиков и проверяем наличие по всем позициям заявки.",
    icon: "search" as const,
  },
  {
    title: "Предложение готово",
    description: "Сформировано предложение по подобранным позициям.",
    icon: "package" as const,
  },
  {
    title: "Счёт выставлен",
    description:
      "Документ подготовлен. Его можно скачать в разделе «Документы».",
    icon: "receipt" as const,
  },
];

const defaultOrderHeader = orderMeta as OrderHeader;

/**
 * Строит отображаемую заявку из актуальной корзины и неизменяемой шапки.
 * Все денежные значения хранятся и считаются в копейках.
 * Ноль в количестве означает удаление позиции, pending не участвует в сумме.
 */
export function buildOrder(
  cart: Cart,
  header: OrderHeader = defaultOrderHeader
): Order {
  const items: OrderItem[] = cart.items
    .filter(
      (item) =>
        Number.isFinite(item.quantity) &&
        item.quantity > 0 &&
        Number.isInteger(item.id)
    )
    .map((item) => {
      const hasMatchedPrice =
        item.status === "matched" &&
        item.unitPriceKopecks !== null &&
        Number.isFinite(item.unitPriceKopecks) &&
        item.unitPriceKopecks >= 0;

      const status: ItemStatus = hasMatchedPrice ? "matched" : "pending";
      return {
        ...item,
        status,
        lineTotalKopecks: hasMatchedPrice
          ? Math.round(item.quantity * (item.unitPriceKopecks as number))
          : null,
      };
    });

  const processedCount = items.filter(
    (item) => item.status === "matched"
  ).length;

  const totalKopecks = items.reduce(
    (sum, item) => sum + (item.lineTotalKopecks ?? 0),
    0
  );

  return {
    ...header,
    number: cart.orderNumber,
    paymentStatus: cart.paymentStatus,
    processedCount,
    totalCount: items.length,
    currency: "RUB",
    totalKopecks,
    items,
  };
}

export function getOrderStats(order: Order) {
  const matched = order.items.filter((item) => item.status === "matched");
  const pending = order.items.filter((item) => item.status === "pending");

  return {
    matched,
    pending,
    matchedCount: order.processedCount,
    pendingCount: pending.length,
    progressPercent:
      order.totalCount > 0
        ? Math.round((order.processedCount / order.totalCount) * 100)
        : 0,
    isPaid: order.paymentStatus === "paid",
  };
}

export function getCurrentStage(order: Order, invoiceIssued: boolean): number {
  if (order.totalCount === 0) return 0;

  const { pendingCount } = getOrderStats(order);
  if (pendingCount > 0) return 1;
  if (!invoiceIssued) return 2;

  return 3;
}

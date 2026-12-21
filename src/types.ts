export type ItemStatus = "matched" | "pending";
export type PaymentStatus = "paid" | "unpaid";

/** Исходная товарная позиция. Производные суммы в корзине не хранятся. */
export interface CartItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
}

/** Данные корзины: метаданные заявки и редактируемый список позиций. */
export interface Cart {
  orderNumber: string;
  paymentStatus: PaymentStatus;
  currency: "RUB";
  items: CartItem[];
}

/** Алиас для мест, где удобнее использовать имя CartData. */
export type CartData = Cart;

/** Единственные данные, которые хранятся в src/data/order.json. */
export interface PayerDetails {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
  note: string;
}

export interface OrderHeader {
  payer: PayerDetails;
  invoice: {
    number: string;
    filename: string;
    url: string;
    isTraining: boolean;
    note: string;
  };
  processingNote: string;
}

/** Представление позиции для UI. lineTotalKopecks вычисляется buildOrder(). */
export interface OrderItem extends CartItem {
  lineTotalKopecks: number | null;
}

/** Полная модель заказа, собираемая из Cart + OrderHeader. */
export interface Order extends OrderHeader {
  number: string;
  paymentStatus: PaymentStatus;
  processedCount: number;
  totalCount: number;
  currency: "RUB";
  totalKopecks: number;
  items: OrderItem[];
}

export interface WorkflowStep {
  title: string;
  description: string;
  icon: IconName;
}

export type IconName =
  | "user"
  | "building"
  | "pin"
  | "mail"
  | "receipt"
  | "clipboard"
  | "check"
  | "search"
  | "package"
  | "file"
  | "truck"
  | "clock"
  | "info"
  | "chevron"
  | "download"
  | "shield"
  | "sparkles"
  | "box"
  | "wallet"
  | "calendar"
  | "edit";

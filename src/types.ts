export type ItemStatus = "matched" | "pending";
export type PaymentStatus = "paid" | "unpaid";

export interface OrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
}

export interface Order {
  number: string;
  paymentStatus: PaymentStatus;
  processedCount: number;
  totalCount: number;
  currency: "RUB";
  totalKopecks: number;
  payer: {
    name: string;
    inn: string;
    kpp: string;
    address: string;
    email: string;
    isFictional: boolean;
    note: string;
  };
  invoice: {
    number: string;
    filename: string;
    url: string;
    isTraining: boolean;
    note: string;
  };
  items: OrderItem[];
  processingNote: string;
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
  | "calendar";

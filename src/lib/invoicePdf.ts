import pdfMakeModule from "pdfmake/build/pdfmake";
import pdfFontsModule from "pdfmake/build/vfs_fonts";
import type { Order, OrderItem } from "../types";

type PdfMakeApi = {
  addVirtualFileSystem: (vfs: Record<string, string>) => void;
  createPdf: (definition: unknown) => {
    download: (filename: string) => Promise<void>;
  };
};

type PdfFontBundle = {
  pdfMake?: { vfs?: Record<string, string> };
  vfs?: Record<string, string>;
  default?: PdfFontBundle | Record<string, string>;
  [fontName: string]: unknown;
};

const pdfMake = pdfMakeModule as unknown as PdfMakeApi;

function isFontVfs(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== "object") return false;
  const entries = Object.entries(value as Record<string, unknown>);
  return (
    entries.length > 0 &&
    entries.every(([filename, contents]) =>
      /\.(ttf|otf|woff2?)$/i.test(filename) && typeof contents === "string"
    )
  );
}

function installFonts(): void {
  const bundle = pdfFontsModule as unknown as PdfFontBundle;
  const candidates: unknown[] = [
    bundle,
    bundle.vfs,
    bundle.pdfMake?.vfs,
    bundle.default,
    (bundle.default as PdfFontBundle | undefined)?.vfs,
    (bundle.default as PdfFontBundle | undefined)?.pdfMake?.vfs,
  ];
  const fontVfs = candidates.find(isFontVfs);

  if (!fontVfs) {
    throw new Error("Не удалось загрузить встроенные шрифты PDF-документа.");
  }
  pdfMake.addVirtualFileSystem(fontVfs);
}

function formatRubles(kopecks: number | null): string {
  if (kopecks === null) return "—";
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(kopecks / 100);
}

function matchedItems(order: Order): OrderItem[] {
  return order.items.filter((item) => item.status === "matched");
}

export async function generateInvoicePdf(order: Order): Promise<void> {
  installFonts();

  const matched = matchedItems(order);
  const pending = order.items.filter((item) => item.status === "pending");
  const tableBody = [
    [
      { text: "№", style: "tableHeader" },
      { text: "Товар поставщика", style: "tableHeader" },
      { text: "Кол-во", style: "tableHeader", alignment: "right" },
      { text: "Цена, руб.", style: "tableHeader", alignment: "right" },
      { text: "Сумма, руб.", style: "tableHeader", alignment: "right" },
    ],
    ...matched.map((item) => [
      String(item.id),
      item.supplierName || item.clientName,
      `${new Intl.NumberFormat("ru-RU").format(item.quantity)} ${item.unit}`,
      formatRubles(item.unitPriceKopecks),
      formatRubles(item.lineTotalKopecks),
    ]),
  ];

  const content: unknown[] = [
    { text: "СЧЁТ", style: "documentTitle" },
    {
      text: `${order.invoice.number} / Заявка №${order.number}`,
      style: "documentSubtitle",
    },
    {
      text: order.invoice.isTraining
        ? "ВЫМЫШЛЕННЫЕ ДАННЫЕ. НЕ ДЛЯ РЕАЛЬНЫХ ПЛАТЕЖЕЙ."
        : "СЧЁТ НА ОПЛАТУ",
      style: "warningBanner",
      margin: [0, 15, 0, 17],
    },
    {
      stack: [
        { text: "Поставщик: ООО Учебный поставщик (вымышленная организация)." },
        { text: `Плательщик: ${order.payer.name}` },
        { text: `ИНН ${order.payer.inn} / КПП ${order.payer.kpp}` },
        { text: `${order.payer.address || "Адрес не указан"} / ${order.payer.email}` },
        { text: "Банковские реквизиты не указаны: документ учебный.", color: "#78879A" },
      ],
      style: "requisites",
      margin: [0, 0, 0, 18],
    },
    {
      table: {
        headerRows: 1,
        widths: ["auto", "*", 58, 76, 82],
        body: tableBody,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? "#E8EEF6" : null),
        hLineColor: () => "#DCE4EE",
        vLineColor: () => "#FFFFFF",
        hLineWidth: (rowIndex: number) => (rowIndex === 0 ? 0.8 : 0.5),
        vLineWidth: () => 0,
        paddingLeft: () => 7,
        paddingRight: () => 7,
        paddingTop: () => 8,
        paddingBottom: () => 8,
      },
      fontSize: 8,
      margin: [0, 0, 0, 16],
    },
    {
      text: `Итого к оплате: ${formatRubles(order.totalKopecks)} руб.`,
      style: "grandTotal",
      alignment: "right",
      margin: [0, 0, 0, 7],
    },
    {
      text: order.invoice.isTraining
        ? "Учебная сумма; отдельное начисление НДС не предусмотрено."
        : "Сумма рассчитана по подобранным позициям.",
      style: "smallNote",
      margin: [0, 0, 0, 12],
    },
  ];

  if (pending.length > 0) {
    content.push({
      text: pending.map((item) =>
        `Позиция ${item.id}: ${item.clientName}, ${item.quantity} ${item.unit} — ожидает подбора, в счёт и итог не включена.`
      ).join("\n"),
      style: "pendingNote",
      margin: [0, 0, 0, 8],
    });
  }

  content.push({
    text: `В счёт включены только ${matched.length} подобранных позиций. ${pending.length === 0 ? "Все позиции заявки подобраны." : "Ожидающие подбора позиции не включены в таблицу и итог."}`,
    style: "smallNote",
    margin: [0, 0, 0, 6],
  });
  content.push({
    text: `Статус оплаты: ${order.paymentStatus === "paid" ? "оплачено" : "не оплачено"}.`,
    style: "smallNote",
    margin: [0, 0, 0, 0],
  });
  content.push({
    text: "Учебный документ / Вымышленные реквизиты / Не для реальных платежей",
    style: "footer",
    margin: [0, 24, 0, 0],
  });

  const definition = {
    pageSize: "A4",
    pageMargins: [38, 38, 38, 42],
    defaultStyle: {
      font: "Roboto",
      fontSize: 9,
      color: "#26364B",
      lineHeight: 1.22,
    },
    styles: {
      documentTitle: {
        fontSize: 24,
        bold: true,
        color: "#1B2C43",
        characterSpacing: 0.4,
      },
      documentSubtitle: {
        fontSize: 10,
        bold: true,
        color: "#33465F",
        margin: [0, 4, 0, 0],
      },
      warningBanner: {
        bold: true,
        fontSize: 9,
        color: "#76551B",
        fillColor: "#FFF4D8",
        lineHeight: 1.3,
      },
      requisites: {
        fontSize: 9,
        lineHeight: 1.35,
      },
      tableHeader: {
        bold: true,
        color: "#31445F",
        fontSize: 8,
      },
      grandTotal: {
        bold: true,
        fontSize: 18,
        color: "#1B2C43",
      },
      smallNote: {
        fontSize: 8,
        color: "#66778F",
        lineHeight: 1.3,
      },
      pendingNote: {
        fontSize: 8,
        color: "#8A681F",
        fillColor: "#FFF8E9",
        lineHeight: 1.35,
      },
      footer: {
        fontSize: 8,
        color: "#8998AB",
      },
    },
    content,
  };

  await pdfMake.createPdf(definition).download(`invoice-${order.number}.pdf`);
}

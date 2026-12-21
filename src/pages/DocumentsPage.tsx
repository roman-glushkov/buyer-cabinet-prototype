import { useState } from "react";
import type { Order } from "../types";
import { Icon } from "../components/Icon";
import { formatMoney } from "../lib/format";
import { generateInvoicePdf } from "../lib/invoicePdf";

export function DocumentsPage({
  order,
  invoiceIssued,
  onInvoiceGenerated,
}: {
  order: Order;
  invoiceIssued: boolean;
  onInvoiceGenerated: () => void;
}) {
  const [downloadError, setDownloadError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const matchedCount = order.items.filter((item) => item.status === "matched").length;
  const pendingItems = order.items.filter((item) => item.status === "pending");

  async function downloadCurrentInvoice() {
    if (isGenerating) return;
    setDownloadError("");
    setIsGenerating(true);
    try {
      await generateInvoicePdf(order);
      onInvoiceGenerated();
    } catch (error) {
      console.error("Не удалось сформировать счёт:", error);
      setDownloadError(
        error instanceof Error
          ? error.message
          : "Не удалось сформировать PDF. Попробуйте ещё раз."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <>
      <div className="breadcrumbs" aria-label="Хлебные крошки">
        <a href="#/order">Главная</a>
        <span>/</span>
        <strong>Документы</strong>
      </div>

      <section className="invoice-section" id="documents">
        <div className="invoice-left">
          <div className="invoice-icon">
            <Icon name="file" size={27} />
          </div>
          <div className="invoice-copy">
            <span className="section-kicker">ДОКУМЕНТЫ ПО ЗАЯВКЕ</span>
            <h2>Счёт на оплату</h2>
            <p>
              № {order.invoice.number} <i /> PDF-документ <i />
              {invoiceIssued ? "Можно скачать актуальную версию" : "Файл будет собран при скачивании"}
            </p>
          </div>
        </div>
        <button
          className="download-button"
          type="button"
          onClick={downloadCurrentInvoice}
          disabled={isGenerating}
        >
          <Icon name="download" size={19} />
          {isGenerating ? "Формируем счёт…" : "Скачать счёт"}
          <span className="download-format">PDF</span>
        </button>
      </section>

      {downloadError && (
        <div className="invoice-error" role="alert">
          <Icon name="info" size={16} /> {downloadError}
        </div>
      )}

      <section className="panel" aria-labelledby="docs-help-title">
        <div className="panel-heading">
          <div>
            <div className="section-kicker">АКТУАЛЬНЫЕ ДАННЫЕ</div>
            <h2 id="docs-help-title">Состав счёта</h2>
            <p>Документ формируется на клиенте с учётом последних изменений корзины и реквизитов.</p>
          </div>
        </div>
        <div className="fact-list">
          <div className="fact-row">
            <span>Счёт</span>
            <strong>{order.invoice.number}</strong>
          </div>
          <div className="fact-row">
            <span>Позиций в счёте</span>
            <strong>{matchedCount} из {order.totalCount}</strong>
          </div>
          <div className="fact-row">
            <span>Сумма к оплате</span>
            <strong className="invoice-number">{formatMoney(order.totalKopecks)}</strong>
          </div>
          <div className="fact-row">
            <span>Статус оплаты</span>
            <strong className={order.paymentStatus === "paid" ? "text-success" : "text-danger"}>
              {order.paymentStatus === "paid" ? "Оплачено" : "Не оплачено"}
            </strong>
          </div>
        </div>
        <div className="facts-footnote">
          <Icon name="info" size={14} />
          {pendingItems.length > 0
            ? "Pending-позиции не входят в таблицу счёта и итоговую сумму. Они перечисляются отдельным пояснением внизу PDF."
            : "Все позиции подобраны и включены в расчёт счёта."}
        </div>
        <div className="invoice-fallback-row">
          <span>Нужен исходный учебный образец?</span>
          <a href={order.invoice.url} download={order.invoice.filename || "invoice-demo.pdf"}>
            Скачать учебный PDF
          </a>
        </div>
      </section>
    </>
  );
}

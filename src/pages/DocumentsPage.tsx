import type { Order } from "../types";
import { Icon } from "../components/Icon";

export function DocumentsPage({ order }: { order: Order }) {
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
              № {order.invoice.number} <i /> PDF-документ <i /> Готов к
              скачиванию
            </p>
          </div>
        </div>
        <a
          className="download-button"
          href={order.invoice.url}
          download={`invoice-${order.number}.pdf`}
        >
          <Icon name="download" size={19} />
          Скачать счёт
          <span className="download-format">PDF</span>
        </a>
      </section>

      <section className="panel" aria-labelledby="docs-help-title">
        <div className="panel-heading">
          <div>
            <div className="section-kicker">КАК ЭТО РАБОТАЕТ</div>
            <h2 id="docs-help-title">Что дальше</h2>
          </div>
        </div>
        <div className="fact-list">
          <div className="fact-row">
            <span>Счёт сформирован по подобранным позициям</span>
            <strong>{order.invoice.number}</strong>
          </div>
          <div className="fact-row">
            <span>Позиций в счёте</span>
            <strong>
              {order.items.filter((i) => i.status === "matched").length} из{" "}
              {order.totalCount}
            </strong>
          </div>
          <div className="fact-row">
            <span>Сумма к оплате</span>
            <strong className="invoice-number">
              {new Intl.NumberFormat("ru-RU", {
                style: "currency",
                currency: "RUB",
                maximumFractionDigits: 0,
              }).format(order.totalKopecks / 100)}
            </strong>
          </div>
        </div>
        <div className="facts-footnote">
          <Icon name="info" size={14} /> Счёт не включает позицию, которая ещё
          ожидает подбора. После её подбора сумма и документ будут обновлены.
        </div>
      </section>
    </>
  );
}

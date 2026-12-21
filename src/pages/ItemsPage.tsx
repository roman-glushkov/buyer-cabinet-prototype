import { useState } from "react";
import type { Order } from "../types";
import { Icon } from "../components/Icon";
import { formatCount, formatMoney } from "../lib/format";

export function ItemsPage({
  order,
  matchedCount,
  progressPercent,
}: {
  order: Order;
  matchedCount: number;
  progressPercent: number;
}) {
  const [showAllDetails, setShowAllDetails] = useState(false);

  return (
    <>
      <div className="breadcrumbs" aria-label="Хлебные крошки">
        <a href="#/order">Главная</a>
        <span>/</span>
        <strong>Товары</strong>
      </div>

      <section
        className="panel products-panel"
        id="items"
        aria-labelledby="items-title"
      >
        <div className="panel-heading products-heading">
          <div>
            <div className="section-kicker">ТОВАРЫ И ПРЕДЛОЖЕНИЕ</div>
            <h2 id="items-title">
              Состав заявки{" "}
              <span className="count-bubble">{order.totalCount}</span>
            </h2>
            <p>Сравните исходный запрос и подобранные товары поставщиков.</p>
          </div>
          <button
            className="details-toggle"
            type="button"
            onClick={() => setShowAllDetails((visible) => !visible)}
            aria-expanded={showAllDetails}
          >
            <Icon name="receipt" size={15} />
            {showAllDetails ? "Скрыть артикулы" : "Показать артикулы"}
          </button>
        </div>

        <div className="table-wrap">
          <table className="products-table">
            <thead>
              <tr>
                <th className="col-number">№</th>
                <th className="col-client">Ваш запрос</th>
                <th className="col-supplier">Предложение поставщика</th>
                <th className="col-quantity">Кол-во</th>
                <th className="col-price">Цена</th>
                <th className="col-total">Сумма</th>
                <th className="col-eta">Отгрузка</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr
                  className={item.status === "pending" ? "pending-row" : ""}
                  key={item.id}
                >
                  <td className="cell-number">
                    {String(item.id).padStart(2, "0")}
                  </td>
                  <td>
                    <div className="client-product-name">{item.clientName}</div>
                    <span className="client-product-caption">
                      По спецификации клиента
                    </span>
                  </td>
                  <td>
                    {item.status === "pending" ? (
                      <div className="supplier-product supplier-product-pending">
                        <img
                          className="product-thumb"
                          src={`/products/product-${item.id}.svg`}
                          alt=""
                          loading="lazy"
                        />
                        <div className="supplier-product-copy">
                          <span className="status-tag status-tag-pending">
                            <i /> Ожидает подбора
                          </span>
                          <strong>Поставщик ещё не предложен</strong>
                          <small>Подбираем аналог и уточняем наличие</small>
                        </div>
                      </div>
                    ) : (
                      <div className="supplier-product">
                        <img
                          className="product-thumb"
                          src={`/products/product-${item.id}.svg`}
                          alt=""
                          loading="lazy"
                        />
                        <div className="supplier-product-copy">
                          <span className="status-tag status-tag-matched">
                            <i /> Подобран
                          </span>
                          <strong>{item.supplierName}</strong>
                          {showAllDetails && (
                            <small>Артикул: {item.supplierSku}</small>
                          )}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="quantity-cell">
                    <strong>{formatCount(item.quantity)}</strong>
                    <span>{item.unit}</span>
                  </td>
                  <td className="numeric-cell price-cell">
                    {formatMoney(item.unitPriceKopecks)}
                  </td>
                  <td className="numeric-cell total-cell">
                    {formatMoney(item.lineTotalKopecks)}
                  </td>
                  <td className="eta-cell">
                    {item.shippingEta ? (
                      <>
                        <Icon name="truck" size={14} />
                        <span>{item.shippingEta}</span>
                      </>
                    ) : (
                      <span className="eta-pending">
                        <Icon name="clock" size={14} />
                        Уточняется
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mobile-product-list">
          {order.items.map((item) => (
            <article
              className={`mobile-product-card ${
                item.status === "pending" ? "mobile-product-pending" : ""
              }`}
              key={item.id}
            >
              <div className="mobile-card-topline">
                <span className="mobile-item-number">
                  ПОЗИЦИЯ {String(item.id).padStart(2, "0")}
                </span>
                {item.status === "matched" ? (
                  <span className="status-tag status-tag-matched">
                    <i /> Подобран
                  </span>
                ) : (
                  <span className="status-tag status-tag-pending">
                    <i /> Ожидает подбора
                  </span>
                )}
              </div>
              <div className="mobile-product-head">
                <img
                  className="mobile-product-image"
                  src={`/products/product-${item.id}.svg`}
                  alt=""
                  loading="lazy"
                />
                <div className="mobile-product-field">
                  <span>Ваш запрос</span>
                  <strong>{item.clientName}</strong>
                </div>
              </div>
              <div className="mobile-product-field mobile-supplier-field">
                <span>Предложение поставщика</span>
                {item.status === "pending" ? (
                  <strong className="mobile-pending-copy">
                    Поставщик ещё не предложен
                  </strong>
                ) : (
                  <strong>{item.supplierName}</strong>
                )}
              </div>
              {showAllDetails && item.supplierSku && (
                <div className="mobile-sku">Артикул: {item.supplierSku}</div>
              )}
              <div className="mobile-facts-grid">
                <div>
                  <span>Количество</span>
                  <strong>
                    {item.quantity} {item.unit}
                  </strong>
                </div>
                <div>
                  <span>Цена за ед.</span>
                  <strong>{formatMoney(item.unitPriceKopecks)}</strong>
                </div>
                <div>
                  <span>Сумма</span>
                  <strong className="mobile-total-value">
                    {formatMoney(item.lineTotalKopecks)}
                  </strong>
                </div>
                <div>
                  <span>Срок отгрузки</span>
                  <strong>{item.shippingEta ?? "Уточняется"}</strong>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="table-legend">
          <span>
            <i className="legend-dot legend-dot-blue" /> Подобран — цена и срок
            известны
          </span>
          <span>
            <i className="legend-dot legend-dot-gray" /> Ожидает подбора —
            расчёт появится позже
          </span>
        </div>

        <div className="totals-banner">
          <div className="totals-banner-copy">
            <span className="totals-eyebrow">
              <Icon name="sparkles" size={15} /> ПРЕДВАРИТЕЛЬНАЯ СТОИМОСТЬ
            </span>
            <strong>
              Итого по {matchedCount} из {order.totalCount} позиций
            </strong>
            <p>Сумма рассчитана по товарам, которые уже удалось подобрать.</p>
            <div className="totals-progress">
              <span style={{ width: `${progressPercent}%` }} />
            </div>
            <small>
              {matchedCount} позиций готовы · {order.totalCount - matchedCount}{" "}
              позиция ожидает подбора
            </small>
          </div>
          <div className="totals-banner-value">
            <span>К ОПЛАТЕ ПО ПОДОБРАННЫМ ПОЗИЦИЯМ</span>
            <strong>{formatMoney(order.totalKopecks)}</strong>
            <em>
              <Icon name="info" size={14} /> Итог может измениться после подбора
              последней позиции.
            </em>
          </div>
        </div>
      </section>
    </>
  );
}

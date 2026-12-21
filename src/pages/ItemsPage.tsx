import { useEffect, useState } from "react";
import type { Order, OrderItem } from "../types";
import { Icon } from "../components/Icon";
import { formatCount, formatMoney } from "../lib/format";

interface ItemsPageProps {
  order: Order;
  matchedCount: number;
  progressPercent: number;
  onQuantityChange: (id: number, quantity: number) => void;
  onPriceChange: (id: number, unitPriceKopecks: number | null) => void;
  onRemoveItem: (id: number) => void;
  onAddItem: () => void;
  onReset: () => void;
}

function PriceEditor({
  item,
  onSave,
}: {
  item: OrderItem;
  onSave: (id: number, price: number | null) => void;
}) {
  const [value, setValue] = useState(
    item.unitPriceKopecks === null
      ? ""
      : (item.unitPriceKopecks / 100).toFixed(2)
  );

  useEffect(() => {
    setValue(
      item.unitPriceKopecks === null
        ? ""
        : (item.unitPriceKopecks / 100).toFixed(2)
    );
  }, [item.unitPriceKopecks]);

  function commit() {
    const normalised = value.trim().replace(",", ".");
    if (!normalised) {
      onSave(item.id, null);
      return;
    }
    const rubles = Number(normalised);
    if (Number.isFinite(rubles) && rubles >= 0) {
      onSave(item.id, Math.round(rubles * 100));
      setValue((Math.round(rubles * 100) / 100).toFixed(2));
    } else {
      setValue(
        item.unitPriceKopecks === null
          ? ""
          : (item.unitPriceKopecks / 100).toFixed(2)
      );
    }
  }

  return (
    <label className="price-editor">
      <input
        className="price-input"
        aria-label={`Цена за единицу, позиция ${item.id}, в рублях`}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <span className="price-currency">₽</span>
    </label>
  );
}

function QuantityEditor({
  item,
  onChange,
  onRemove,
}: {
  item: OrderItem;
  onChange: (id: number, quantity: number) => void;
  onRemove: (id: number) => void;
}) {
  return (
    <div className="qty-editor">
      <div className="qty-stepper">
        <button
          type="button"
          className="qty-btn"
          aria-label={`Уменьшить количество: ${item.clientName}`}
          onClick={() => onChange(item.id, item.quantity - 1)}
        >
          −
        </button>
        <strong className="qty-value">{formatCount(item.quantity)}</strong>
        <button
          type="button"
          className="qty-btn"
          aria-label={`Увеличить количество: ${item.clientName}`}
          onClick={() => onChange(item.id, item.quantity + 1)}
        >
          +
        </button>
        <span className="qty-unit">{item.unit}</span>
      </div>
      <button
        type="button"
        className="remove-link"
        aria-label={`Удалить позицию: ${item.clientName}`}
        title="Удалить позицию"
        onClick={() => onRemove(item.id)}
      >
        Удалить
      </button>
    </div>
  );
}

function ProductImage({
  id,
  mobile = false,
}: {
  id: number;
  mobile?: boolean;
}) {
  return (
    <img
      className={mobile ? "mobile-product-image" : "product-thumb"}
      src={`/products/product-${id}.svg`}
      alt=""
      loading="lazy"
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = "/products/product-10.svg";
      }}
    />
  );
}

export function ItemsPage({
  order,
  matchedCount,
  progressPercent,
  onQuantityChange,
  onPriceChange,
  onRemoveItem,
  onAddItem,
  onReset,
}: ItemsPageProps) {
  const [showAllDetails, setShowAllDetails] = useState(false);
  const pendingCount = order.totalCount - matchedCount;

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
            <p>
              Меняйте количество и цену — стоимость и прогресс пересчитываются
              автоматически.
            </p>
          </div>
          <div className="products-actions">
            <button
              className="details-toggle"
              type="button"
              onClick={() => setShowAllDetails((visible) => !visible)}
              aria-expanded={showAllDetails}
            >
              <Icon name="receipt" size={15} />
              {showAllDetails ? "Скрыть артикулы" : "Показать артикулы"}
            </button>
            <button
              className="details-toggle"
              type="button"
              onClick={onAddItem}
            >
              + Добавить позицию
            </button>
            <button className="details-toggle" type="button" onClick={onReset}>
              ↺ Сбросить к исходным данным
            </button>
          </div>
        </div>

        {order.items.length === 0 ? (
          <div className="empty-state">
            <Icon name="package" size={30} />
            <h3>В корзине пока нет позиций</h3>
            <p>Добавьте позицию или восстановите исходную заявку.</p>
            <button
              className="details-toggle"
              type="button"
              onClick={onAddItem}
            >
              Добавить позицию
            </button>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="products-table">
                <thead>
                  <tr>
                    <th className="col-number">№</th>
                    <th className="col-client">Ваш запрос</th>
                    <th className="col-supplier">Предложение поставщика</th>
                    <th className="col-quantity">Количество</th>
                    <th className="col-price">Цена за ед.</th>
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
                        <div className="client-product-name">
                          {item.clientName}
                        </div>
                        <span className="client-product-caption">
                          По спецификации клиента
                        </span>
                      </td>
                      <td>
                        {item.status === "pending" ? (
                          <div className="supplier-product supplier-product-pending">
                            <ProductImage id={item.id} />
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
                            <ProductImage id={item.id} />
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
                        <QuantityEditor
                          item={item}
                          onChange={onQuantityChange}
                          onRemove={onRemoveItem}
                        />
                      </td>
                      <td className="numeric-cell price-cell">
                        {item.status === "matched" ? (
                          <PriceEditor item={item} onSave={onPriceChange} />
                        ) : (
                          "—"
                        )}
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
                            <Icon name="clock" size={14} /> Уточняется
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
                    <ProductImage id={item.id} mobile />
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
                    <div className="mobile-sku">
                      Артикул: {item.supplierSku}
                    </div>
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
                  <div className="mobile-edit-row">
                    <QuantityEditor
                      item={item}
                      onChange={onQuantityChange}
                      onRemove={onRemoveItem}
                    />
                    {item.status === "matched" && (
                      <PriceEditor item={item} onSave={onPriceChange} />
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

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
              {matchedCount} позиций готовы · {pendingCount} ожидают подбора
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

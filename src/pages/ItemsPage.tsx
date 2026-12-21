import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from "react";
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
  onAddItem: (clientName: string, quantity: number) => void;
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
      const kopecks = Math.round(rubles * 100);
      onSave(item.id, kopecks);
      setValue((kopecks / 100).toFixed(2));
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
        aria-label={`Цена за единицу, позиция ${item.id}, в рублях`}
        className="price-editor-input"
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <span>₽</span>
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
    <div className="quantity-editor">
      <div className="qty-stepper">
        <button
          className="qty-btn"
          type="button"
          aria-label={`Уменьшить количество: ${item.clientName}`}
          onClick={() => onChange(item.id, item.quantity - 1)}
        >
          −
        </button>
        <strong className="qty-value">{formatCount(item.quantity)}</strong>
        <button
          className="qty-btn"
          type="button"
          aria-label={`Увеличить количество: ${item.clientName}`}
          onClick={() => onChange(item.id, item.quantity + 1)}
        >
          +
        </button>
        <span className="qty-unit">{item.unit}</span>
      </div>
      <button
        className="remove-link"
        type="button"
        aria-label={`Удалить позицию: ${item.clientName}`}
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
  const base = import.meta.env.BASE_URL;
  return (
    <img
      className={mobile ? "mobile-product-image" : "product-thumb"}
      src={`${base}products/product-${id}.jpeg`}
      alt=""
      loading="lazy"
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = `${base}products/product-10.jpeg`;
      }}
    />
  );
}

function ProductModal({
  item,
  onClose,
  dialogRef,
}: {
  item: OrderItem;
  onClose: () => void;
  dialogRef: RefObject<HTMLDivElement>;
}) {
  const isPending = item.status === "pending";

  return (
    <div
      className="product-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="product-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        aria-describedby="product-modal-description"
        ref={dialogRef}
        tabIndex={-1}
      >
        <button
          className="product-modal-close"
          type="button"
          aria-label="Закрыть карточку товара"
          onClick={onClose}
        >
          ×
        </button>

        <div className="product-modal-image-wrap">
          <ProductImage id={item.id} />
        </div>

        <div className="product-modal-content">
          <div className="product-modal-topline">
            <span className="product-modal-position">
              ПОЗИЦИЯ {String(item.id).padStart(2, "0")}
            </span>
            <span
              className={`status-tag ${
                isPending ? "status-tag-pending" : "status-tag-matched"
              }`}
            >
              <i /> {isPending ? "Ожидает подбора" : "Подобран"}
            </span>
          </div>

          <h2 id="product-modal-title">
            {isPending ? "Поставщик ещё не предложен" : item.supplierName}
          </h2>
          <p
            className="product-modal-description"
            id="product-modal-description"
          >
            {isPending
              ? "Поставщик ещё не предложен. Подбираем аналог и уточняем наличие."
              : "Предложение поставщика по исходной позиции покупателя."}
          </p>

          {item.supplierSku && (
            <div className="product-modal-sku">
              <span>Артикул</span>
              <strong>{item.supplierSku}</strong>
            </div>
          )}

          <div className="product-modal-details">
            <div className="product-modal-detail product-modal-detail-wide">
              <span>Исходное название клиента</span>
              <strong>{item.clientName}</strong>
            </div>
            <div className="product-modal-detail">
              <span>Количество</span>
              <strong>
                {formatCount(item.quantity)} {item.unit}
              </strong>
            </div>
            <div className="product-modal-detail">
              <span>Срок отгрузки</span>
              <strong>{item.shippingEta || "Уточняется"}</strong>
            </div>
            {!isPending && (
              <>
                <div className="product-modal-detail">
                  <span>Цена за единицу</span>
                  <strong>{formatMoney(item.unitPriceKopecks)}</strong>
                </div>
                <div className="product-modal-detail">
                  <span>Сумма по позиции</span>
                  <strong className="product-modal-total">
                    {formatMoney(item.lineTotalKopecks)}
                  </strong>
                </div>
              </>
            )}
          </div>

          {isPending && (
            <div className="product-modal-pending-note">
              <Icon name="info" size={17} />
              <span>
                Цена и сумма появятся после выбора поставщика. Эта позиция пока
                не входит в итог.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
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
  const [selectedItem, setSelectedItem] = useState<OrderItem | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newQuantity, setNewQuantity] = useState("1");
  const [addError, setAddError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const addDialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const pendingCount = order.totalCount - matchedCount;

  function openProduct(item: OrderItem, event: MouseEvent<HTMLElement>) {
    triggerRef.current = event.currentTarget;
    setSelectedItem(item);
  }

  function closeProduct() {
    setSelectedItem(null);
  }

  function openAddModal() {
    setNewClientName("");
    setNewQuantity("1");
    setAddError("");
    setIsAddOpen(true);
  }

  function closeAddModal() {
    setIsAddOpen(false);
  }

  function submitAddModal() {
    const name = newClientName.trim();
    const qty = Number(newQuantity.replace(",", "."));

    if (!name) {
      setAddError("Укажите название позиции.");
      return;
    }
    if (!Number.isFinite(qty) || qty < 1 || !Number.isInteger(qty)) {
      setAddError("Количество должно быть целым числом не меньше 1.");
      return;
    }

    onAddItem(name, qty);
    setIsAddOpen(false);
  }

  useEffect(() => {
    if (!selectedItem) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const closeButton = dialog?.querySelector<HTMLButtonElement>(
      ".product-modal-close"
    );
    closeButton?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setSelectedItem(null);
        return;
      }
      if (event.key !== "Tab" || !dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      triggerRef.current?.focus();
      if (!triggerRef.current) previousFocus?.focus();
    };
  }, [selectedItem]);

  useEffect(() => {
    if (!isAddOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsAddOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isAddOpen]);

  const renderSupplierName = (item: OrderItem, mobile = false) => (
    <button
      className={`product-name-button ${
        mobile ? "product-name-button-mobile" : ""
      } ${item.status === "pending" ? "product-name-pending" : ""}`}
      type="button"
      onClick={(event) => openProduct(item, event)}
    >
      {item.status === "pending"
        ? "Поставщик ещё не предложен"
        : item.supplierName}
    </button>
  );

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
              onClick={openAddModal}
            >
              + Добавить
            </button>
            <button className="details-toggle" type="button" onClick={onReset}>
              ↺ Сбросить
            </button>
          </div>
        </div>

        {order.items.length === 0 ? (
          <div className="empty-state">
            <Icon name="package" size={32} />
            <h3>В корзине пока нет позиций</h3>
            <p>Добавьте позицию или восстановите исходную заявку.</p>
            <button
              className="details-toggle"
              type="button"
              onClick={openAddModal}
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
                    <th className="col-quantity">Кол-во и управление</th>
                    <th className="col-price">Цена за ед., ₽</th>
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
                        <div
                          className={`supplier-product ${
                            item.status === "pending"
                              ? "supplier-product-pending"
                              : ""
                          }`}
                        >
                          <button
                            className="product-preview-button"
                            type="button"
                            aria-label={`Открыть товар: ${
                              item.supplierName ?? item.clientName
                            }`}
                            onClick={(event) => openProduct(item, event)}
                          >
                            <ProductImage id={item.id} />
                          </button>
                          <div className="supplier-product-copy">
                            <span
                              className={`status-tag ${
                                item.status === "pending"
                                  ? "status-tag-pending"
                                  : "status-tag-matched"
                              }`}
                            >
                              <i />{" "}
                              {item.status === "pending"
                                ? "Ожидает подбора"
                                : "Подобран"}
                            </span>
                            {renderSupplierName(item)}
                            {showAllDetails && item.supplierSku && (
                              <small>Артикул: {item.supplierSku}</small>
                            )}
                            {item.status === "pending" && (
                              <small>Подбираем аналог и уточняем наличие</small>
                            )}
                          </div>
                        </div>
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
                    <span
                      className={`status-tag ${
                        item.status === "matched"
                          ? "status-tag-matched"
                          : "status-tag-pending"
                      }`}
                    >
                      <i />{" "}
                      {item.status === "matched"
                        ? "Подобран"
                        : "Ожидает подбора"}
                    </span>
                  </div>
                  <div className="mobile-product-head">
                    <button
                      className="product-preview-button mobile-preview-button"
                      type="button"
                      aria-label={`Открыть товар: ${
                        item.supplierName ?? item.clientName
                      }`}
                      onClick={(event) => openProduct(item, event)}
                    >
                      <ProductImage id={item.id} mobile />
                    </button>
                    <div className="mobile-product-field">
                      <span>Ваш запрос</span>
                      <strong>{item.clientName}</strong>
                    </div>
                  </div>
                  <div className="mobile-product-field mobile-supplier-field">
                    <span>Предложение поставщика</span>
                    {renderSupplierName(item, true)}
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
                      <strong>
                        {item.status === "pending"
                          ? "—"
                          : formatMoney(item.unitPriceKopecks)}
                      </strong>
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

        <div className="totals-card">
          <div className="totals-card-rows">
            <div className="totals-card-row">
              <span>Товары ({matchedCount})</span>
              <strong>{formatMoney(order.totalKopecks)}</strong>
            </div>
            <div className="totals-card-row totals-card-pending">
              <span>Ожидают подбора ({pendingCount})</span>
              <strong>{pendingCount > 0 ? "Уточняется" : "—"}</strong>
            </div>
          </div>
          <div
            className="totals-card-progress"
            aria-label={`Подобрано ${progressPercent}% позиций`}
          >
            <span style={{ width: `${progressPercent}%` }} />
          </div>
          <div className="totals-card-bottom">
            <div>
              <span className="totals-card-label">Итого</span>
              <strong className="totals-card-total">
                {formatMoney(order.totalKopecks)}
              </strong>
              <small className="totals-card-note">
                {order.totalCount > 0 && pendingCount === 0
                  ? "Все позиции подобраны"
                  : order.totalCount === 0
                  ? "Добавьте позиции, чтобы сформировать итог"
                  : "Итог может измениться после подбора последней позиции"}
              </small>
            </div>
            <a className="totals-card-link" href="#/documents">
              Перейти к счёту <Icon name="chevron" size={15} />
            </a>
          </div>
        </div>
      </section>

      {selectedItem && (
        <ProductModal
          item={selectedItem}
          onClose={closeProduct}
          dialogRef={dialogRef}
        />
      )}

      {isAddOpen && (
        <div
          className="product-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAddModal();
          }}
        >
          <div
            className="product-modal add-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-modal-title"
            ref={addDialogRef}
            tabIndex={-1}
          >
            <button
              className="product-modal-close"
              type="button"
              aria-label="Закрыть окно добавления"
              onClick={closeAddModal}
            >
              ×
            </button>

            <div className="add-modal-content">
              <div className="product-modal-topline">
                <span className="product-modal-position">НОВАЯ ПОЗИЦИЯ</span>
                <span className="status-tag status-tag-pending">
                  <i /> Ожидает подбора
                </span>
              </div>

              <h2 id="add-modal-title">Добавить позицию в заявку</h2>
              <p className="product-modal-description">
                Укажите, что нужно подобрать, и количество. Позиция появится в
                заявке со статусом «Ожидает подбора».
              </p>

              <div className="add-modal-fields">
                <label className="add-modal-field">
                  <span>Ваш запрос</span>
                  <input
                    className="payer-edit-input"
                    type="text"
                    value={newClientName}
                    onChange={(event) => {
                      setNewClientName(event.target.value);
                      setAddError("");
                    }}
                    placeholder="Например: Тройник DN160/110 45°"
                    autoFocus
                  />
                </label>

                <label className="add-modal-field add-modal-field-qty">
                  <span>Количество, шт.</span>
                  <input
                    className="payer-edit-input"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    value={newQuantity}
                    onChange={(event) => {
                      setNewQuantity(event.target.value);
                      setAddError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") submitAddModal();
                    }}
                  />
                </label>
              </div>

              {addError && (
                <div className="add-modal-error" role="alert">
                  {addError}
                </div>
              )}

              <div className="add-modal-actions">
                <button
                  className="payer-cancel-button"
                  type="button"
                  onClick={closeAddModal}
                >
                  Отмена
                </button>
                <button
                  className="payer-save-button"
                  type="button"
                  onClick={submitAddModal}
                >
                  Добавить позицию
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

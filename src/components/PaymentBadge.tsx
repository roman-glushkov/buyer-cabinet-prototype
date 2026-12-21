import { Icon } from "./Icon";

export function PaymentBadge({ isPaid }: { isPaid: boolean }) {
  return (
    <div className={`payment-badge ${isPaid ? "payment-badge-paid" : ""}`}>
      <span className="payment-icon">
        <Icon name={isPaid ? "check" : "wallet"} size={20} />
      </span>
      <span className="payment-copy">
        <small>СТАТУС ОПЛАТЫ</small>
        <strong>{isPaid ? "Оплачено" : "Ожидает оплаты"}</strong>
        <em>{isPaid ? "Оплата подтверждена" : "Счёт готов к оплате"}</em>
      </span>
      <span className="payment-status-dot" />
    </div>
  );
}

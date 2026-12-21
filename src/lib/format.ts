const moneyFormatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const countFormatter = new Intl.NumberFormat("ru-RU");

export function formatMoney(kopecks: number | null): string {
  if (kopecks === null) return "—";
  return moneyFormatter.format(kopecks / 100);
}

export function formatCount(value: number): string {
  return countFormatter.format(value);
}

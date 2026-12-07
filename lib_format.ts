export const brl = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const pct = (value: number) =>
  `${(value * 100).toFixed(1).replace(".", ",")}%`;

export const monthName = (month: number) =>
  new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(new Date(2026, month - 1, 1));

export function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

export function monthKey(date: string) {
  const d = new Date(`${date}T12:00:00`);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function isSameMonth(date: string, year: number, month: number) {
  const d = new Date(`${date}T12:00:00`);
  return d.getFullYear() === year && d.getMonth() + 1 === month;
}

export function estimateNetSalary(s: {salaryGross: number; inssPct: number; payrollOtherDiscounts: number}) {
  return Math.max(0, s.salaryGross - s.salaryGross * s.inssPct - s.payrollOtherDiscounts);
}

export function firstPayment(s: {salaryGross: number; firstPaymentPct: number}) {
  return s.salaryGross * s.firstPaymentPct;
}

export function secondPayment(s: {salaryGross: number; inssPct: number; payrollOtherDiscounts: number; firstPaymentPct: number}) {
  const net = estimateNetSalary(s);
  return Math.max(0, net - firstPayment(s));
}
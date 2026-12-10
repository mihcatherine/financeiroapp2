export const brl = (value: number) =>
  Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export const pct = (value: number) =>
  `${(Number(value || 0) * 100).toFixed(1).replace(".", ",")}%`;

export const monthName = (month: number) =>
  new Intl.DateTimeFormat("pt-BR", {
    month: "long",
  }).format(new Date(2026, month - 1, 1));

export function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

/**
 * Arredonda um valor monetário para duas casas decimais.
 */
export function roundMoney(value: number): number {
  return Math.round(
    (Number(value || 0) + Number.EPSILON) * 100
  ) / 100;
}

/**
 * Gera a chave do mês no formato AAAA-MM.
 */
export function monthKey(date: string) {
  if (!date) return "";

  const d = new Date(`${date.slice(0, 10)}T12:00:00`);

  if (Number.isNaN(d.getTime())) return "";

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Verifica se uma data pertence ao mês e ano selecionados.
 */
export function isSameMonth(
  date: string,
  year: number,
  month: number
) {
  if (!date) return false;

  const d = new Date(`${date.slice(0, 10)}T12:00:00`);

  if (Number.isNaN(d.getTime())) return false;

  return (
    d.getFullYear() === year &&
    d.getMonth() + 1 === month
  );
}

/**
 * Calcula o salário líquido previsto.
 *
 * O INSS é arredondado primeiro para centavos.
 * Os demais descontos são subtraídos em seguida.
 */
export function estimateNetSalary(s: {
  salaryGross: number;
  inssPct: number;
  payrollOtherDiscounts: number;
}) {
  const gross = Math.max(0, Number(s.salaryGross || 0));
  const inssPercentage = Math.max(0, Number(s.inssPct || 0));

  const otherDiscounts = Math.max(
    0,
    Number(s.payrollOtherDiscounts || 0)
  );

  const inss = roundMoney(gross * inssPercentage);

  return Math.max(
    0,
    roundMoney(gross - inss - otherDiscounts)
  );
}

/**
 * Calcula o adiantamento salarial previsto.
 *
 * O percentual é aplicado sobre o salário bruto.
 * Este é o pagamento do dia 20.
 */
export function firstPayment(s: {
  salaryGross: number;
  firstPaymentPct: number;
}) {
  const gross = Math.max(0, Number(s.salaryGross || 0));

  const percentage = Math.max(
    0,
    Number(s.firstPaymentPct || 0)
  );

  return roundMoney(gross * percentage);
}

/**
 * Calcula o pagamento restante do salário líquido.
 *
 * Este é o pagamento do dia 5.
 */
export function secondPayment(s: {
  salaryGross: number;
  inssPct: number;
  payrollOtherDiscounts: number;
  firstPaymentPct: number;
}) {
  const net = estimateNetSalary(s);
  const advance = firstPayment(s);

  return Math.max(0, roundMoney(net - advance));
}

/**
 * Nomes explícitos para utilização nos novos componentes.
 */
export function day20Advance(s: {
  salaryGross: number;
  firstPaymentPct: number;
}) {
  return firstPayment(s);
}

export function day5SalaryBalance(s: {
  salaryGross: number;
  inssPct: number;
  payrollOtherDiscounts: number;
  firstPaymentPct: number;
}) {
  return secondPayment(s);
}

import type {
  Card,
  Goal,
  Investment,
  RecurringExpense,
  Settings,
  Transaction,
} from "./domain_types";

import { isSameMonth, estimateNetSalary } from "./lib_format";

function validDate(value?: string): Date | null {
  if (!value) return null;

  const date = new Date(`${value.slice(0, 10)}T12:00:00`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function monthIndex(date: Date): number {
  return date.getFullYear() * 12 + date.getMonth();
}

/**
 * Valor de uma parcela mensal.
 * O valor armazenado na transação representa a compra total.
 */
export function installmentAmount(transaction: Transaction): number {
  const total = Math.max(1, Number(transaction.totalInstallments || 1));

  return total > 1
    ? Number(transaction.amount || 0) / total
    : Number(transaction.amount || 0);
}

/**
 * Retorna as transações que impactam o mês selecionado.
 * Compras parceladas são distribuídas a partir da data da primeira parcela.
 * Transferências e pagamentos de cartão não são tratados como despesas novas.
 */
export function monthlyTransactions(
  transactions: Transaction[],
  year: number,
  month: number
): Transaction[] {
  const target = new Date(year, month - 1, 1);
  const targetIndex = monthIndex(target);

  return transactions.filter((transaction) => {
    if (
      transaction.type === "Entrada" ||
      transaction.type === "Investimento"
    ) {
      return isSameMonth(transaction.date, year, month);
    }

    if (transaction.type !== "Saída") {
      return false;
    }

    const total = Math.max(
      1,
      Number(transaction.totalInstallments || 1)
    );

    if (total === 1) {
      return isSameMonth(transaction.date, year, month);
    }

    const firstDate =
      validDate(transaction.firstInstallmentDate) ||
      validDate(transaction.date);

    if (!firstDate) return false;

    const firstIndex = monthIndex(firstDate);
    const lastIndex = firstIndex + total - 1;

    return (
      targetIndex >= firstIndex &&
      targetIndex <= lastIndex
    );
  });
}

/**
 * Valor total comprometido no limite de um cartão.
 * Para compras parceladas, considera o valor total da compra,
 * e não apenas a parcela do mês.
 */
export function cardCommittedAmount(
  transactions: Transaction[],
  cardId: string
): number {
  const purchases = transactions
    .filter(
      (transaction) =>
        transaction.type === "Saída" &&
        transaction.cardId === cardId
    )
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0
    );

  const payments = transactions
    .filter(
      (transaction) =>
        transaction.type === "Pagamento de cartão" &&
        transaction.cardId === cardId
    )
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0
    );

  return Math.max(0, purchases - payments);
}

/**
 * Converte despesas recorrentes para uma estimativa mensal.
 * Isso serve para mostrar compromissos previstos, sem duplicá-los
 * nas despesas efetivamente lançadas.
 */
export function recurringMonthlyAmount(
  item: RecurringExpense
): number {
  if (!item.active) return 0;

  const amount = Number(item.amount || 0);

  switch (item.frequency) {
    case "Semanal":
      return (amount * 52) / 12;

    case "Anual":
      return amount / 12;

    case "Mensal":
    default:
      return amount;
  }
}

/**
 * Calcula os indicadores financeiros do mês.
 */
export function metrics(
  transactions: Transaction[],
  cards: Card[],
  settings: Settings,
  year: number,
  month: number
) {
  const monthTransactions = monthlyTransactions(
    transactions,
    year,
    month
  );

  const incomeTransactions = monthTransactions.filter(
    (transaction) => transaction.type === "Entrada"
  );

  const registeredIncome = incomeTransactions.reduce(
    (total, transaction) =>
      total + Number(transaction.amount || 0),
    0
  );

  /*
   * Se houver entradas cadastradas no mês, elas são a fonte de renda.
   * Caso contrário, usamos o salário líquido estimado nas configurações.
   * Isso evita somar o salário duas vezes quando ele já foi lançado.
   */
  const estimatedSalary =
    estimateNetSalary(settings) +
    Number(settings.otherMonthlyIncome || 0);

  const income =
    incomeTransactions.length > 0
      ? registeredIncome
      : estimatedSalary;

  const expenses = monthTransactions
    .filter((transaction) => transaction.type === "Saída")
    .reduce(
      (total, transaction) =>
        total + installmentAmount(transaction),
      0
    );

  const investments = monthTransactions
    .filter(
      (transaction) => transaction.type === "Investimento"
    )
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0
    );

  const cardSpend = monthTransactions
    .filter(
      (transaction) =>
        transaction.type === "Saída" &&
        transaction.paymentMethod === "Cartão de crédito"
    )
    .reduce(
      (total, transaction) =>
        total + installmentAmount(transaction),
      0
    );

  const totalLimit = cards.reduce(
    (total, card) =>
      total + Number(card.limit || 0),
    0
  );

  const usedLimit = cards.reduce(
    (total, card) =>
      total +
      (card.id
        ? cardCommittedAmount(transactions, card.id)
        : 0),
    0
  );

  const available = income - expenses - investments;

  return {
    income,
    expenses,
    investments,
    saved: Math.max(0, available),
    available,
    cardSpend,
    totalLimit,
    usedLimit,
    availableLimit: Math.max(0, totalLimit - usedLimit),
  };
}

/**
 * Calcula o progresso de uma meta.
 */
export function goalProgress(goal: Goal): number {
  if (goal.targetAmount <= 0) return 0;

  return Math.min(
    1,
    Math.max(0, goal.currentAmount / goal.targetAmount)
  );
}

/**
 * Projeção bruta de investimento.
 *
 * Se a taxa anual informada for maior que zero, ela será utilizada.
 * Caso contrário, a projeção utilizará o CDI configurado
 * multiplicado pelo percentual do CDI do investimento.
 *
 * A projeção não desconta IR, IOF ou taxas.
 */
export function estimateInvestment(
  investment: Investment,
  cdiAnnualPct: number
) {
  const annualRate =
    Number(investment.annualRatePct || 0) > 0
      ? Number(investment.annualRatePct) / 100
      : (
          Number(cdiAnnualPct || 0) *
          Number(investment.cdiPct ?? 100)
        ) / 100;

  const months = Math.max(
    0,
    Math.floor(Number(investment.termMonths ?? 12))
  );

  const monthlyRate =
    Math.pow(1 + annualRate, 1 / 12) - 1;

  let balance = Number(investment.initialAmount || 0);

  const monthlyContribution = Number(
    investment.monthlyContribution || 0
  );

  for (let month = 0; month < months; month++) {
    balance = balance * (1 + monthlyRate);
    balance += monthlyContribution;
  }

  const contributed =
    Number(investment.initialAmount || 0) +
    monthlyContribution * months;

  return {
    contributed,
    estimatedYield: balance - contributed,
    gross: balance,
  };
}

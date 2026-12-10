import type {
  Card,
  Goal,
  Investment,
  RecurringExpense,
  Settings,
  Transaction,
} from "./domain_types";

import { estimateNetSalary, isSameMonth } from "./lib_format";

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
  const total = Math.max(
    1,
    Math.floor(Number(transaction.totalInstallments || 1)),
  );

  const amount = Number(transaction.amount || 0);

  return total > 1 ? amount / total : amount;
}

/**
 * Retorna as transações que impactam o mês selecionado.
 *
 * Compras no cartão utilizam a data da primeira fatura.
 * Compras parceladas são distribuídas pelos meses seguintes.
 * Entradas e investimentos utilizam a data efetiva do lançamento.
 */
export function monthlyTransactions(
  transactions: Transaction[],
  year: number,
  month: number,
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
      Math.floor(Number(transaction.totalInstallments || 1)),
    );

    const isCreditCard =
      transaction.paymentMethod === "Cartão de crédito";

    // Compras no crédito, inclusive à vista, usam a primeira fatura.
    // Outras compras parceladas usam a data da primeira parcela.
    if (isCreditCard || total > 1) {
      const firstDate =
        validDate(transaction.firstInstallmentDate) ||
        validDate(transaction.date);

      if (!firstDate) return false;

      const firstIndex = monthIndex(firstDate);
      const lastIndex = firstIndex + total - 1;

      return targetIndex >= firstIndex && targetIndex <= lastIndex;
    }

    return isSameMonth(transaction.date, year, month);
  });
}

/**
 * Valor total comprometido no limite do cartão.
 * Considera o valor integral das compras parceladas.
 */
export function cardCommittedAmount(
  transactions: Transaction[],
  cardId: string,
): number {
  const purchases = transactions
    .filter(
      (transaction) =>
        transaction.type === "Saída" &&
        transaction.cardId === cardId,
    )
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0,
    );

  const payments = transactions
    .filter(
      (transaction) =>
        transaction.type === "Pagamento de cartão" &&
        transaction.cardId === cardId,
    )
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0,
    );

  return Math.max(0, purchases - payments);
}

/**
 * Converte despesas recorrentes em uma estimativa mensal.
 * Não são descontadas do saldo real.
 */
export function recurringMonthlyAmount(
  item: RecurringExpense,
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
 *
 * Renda real:
 * somente lançamentos do tipo Entrada.
 *
 * Renda prevista:
 * salário líquido estimado e outras rendas previstas.
 *
 * Despesas recorrentes:
 * são previsões e não são descontadas do saldo real.
 */
export function metrics(
  transactions: Transaction[],
  cards: Card[],
  settings: Settings,
  year: number,
  month: number,
  recurring: RecurringExpense[] = [],
) {
  const monthTransactions = monthlyTransactions(
    transactions,
    year,
    month,
  );

  // Renda efetivamente recebida
  const income = monthTransactions
    .filter((transaction) => transaction.type === "Entrada")
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0,
    );

  // Renda prevista nas configurações
  const projectedIncome =
    estimateNetSalary(settings) +
    Number(settings.otherMonthlyIncome || 0);

  // Despesas efetivamente lançadas
  const expenses = monthTransactions
    .filter((transaction) => transaction.type === "Saída")
    .reduce(
      (total, transaction) =>
        total + installmentAmount(transaction),
      0,
    );

  // Investimentos efetivamente lançados
  const investments = monthTransactions
    .filter((transaction) => transaction.type === "Investimento")
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0,
    );

  // Gastos no cartão referentes à fatura do mês
  const cardSpend = monthTransactions
    .filter(
      (transaction) =>
        transaction.type === "Saída" &&
        transaction.paymentMethod === "Cartão de crédito",
    )
    .reduce(
      (total, transaction) =>
        total + installmentAmount(transaction),
      0,
    );

  // Previsão de despesas recorrentes
  const periodEnd = new Date(year, month, 0, 23, 59, 59);

  const recurringExpenses = recurring.reduce((total, item) => {
    if (!item.active) return total;

    const nextDate = validDate(item.nextDate);

    if (nextDate && nextDate > periodEnd) {
      return total;
    }

    return total + recurringMonthlyAmount(item);
  }, 0);

  // Limites dos cartões
  const totalLimit = cards.reduce(
    (total, card) => total + Number(card.limit || 0),
    0,
  );

  const usedLimit = cards.reduce(
    (total, card) =>
      total +
      (card.id
        ? cardCommittedAmount(transactions, card.id)
        : 0),
    0,
  );

  // Saldo real: entradas menos despesas e investimentos.
  const available = income - expenses - investments;

  return {
    income,
    projectedIncome,
    expenses,
    recurringExpenses,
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
    Math.max(0, goal.currentAmount / goal.targetAmount),
  );
}

/**
 * Projeção bruta de investimento.
 *
 * Se a taxa anual informada for maior que zero, ela será utilizada.
 * Caso contrário, utiliza o CDI configurado multiplicado
 * pelo percentual do CDI do investimento.
 *
 * Não desconta IR, IOF ou taxas.
 */
export function estimateInvestment(
  investment: Investment,
  cdiAnnualPct: number,
) {
  const annualRate =
    Number(investment.annualRatePct || 0) > 0
      ? Number(investment.annualRatePct) / 100
      : (Number(cdiAnnualPct || 0) *
          Number(investment.cdiPct ?? 100)) /
        100;

  const months = Math.max(
    0,
    Math.floor(Number(investment.termMonths ?? 12)),
  );

  const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;

  let balance = Number(investment.initialAmount || 0);

  const monthlyContribution = Number(
    investment.monthlyContribution || 0,
  );

  for (let month = 0; month < months; month++) {
    balance *= 1 + monthlyRate;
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

/**
 * Soma as despesas recorrentes ativas pagas com cartão,
 * convertendo frequências semanal e anual para valor mensal.
 */
export function recurringCardAmount(
  recurring: RecurringExpense[],
): number {
  return recurring.reduce((total, item) => {
    if (
      !item.active ||
      item.paymentMethod !== "Cartão de crédito"
    ) {
      return total;
    }

    return total + recurringMonthlyAmount(item);
  }, 0);
}

/**
 * Previsão mensal: despesas recorrentes no crédito + orçamento variável.
 * Não representa o limite bancário do cartão.
 */
export function projectedCardBudget(
  recurring: RecurringExpense[],
  settings: Settings,
): number {
  return (
    recurringCardAmount(recurring) +
    Number(settings.variableBudget ?? 500)
  );
}

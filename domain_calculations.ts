import type { Card, Goal, Investment, Settings, Transaction } from "./domain_types";
import { isSameMonth } from "./lib_format";

export function monthlyTransactions(tx: Transaction[], year: number, month: number) {
  return tx.filter(t => {
    if (t.type === "Entrada" || t.type === "Investimento") return isSameMonth(t.date, year, month);
    if (t.type !== "Saída") return false;
    const total = t.totalInstallments ?? 1;
    if (total <= 1) return isSameMonth(t.date, year, month);
    const start = new Date(`${(t.firstInstallmentDate ?? t.date)}T12:00:00`);
    const target = new Date(year, month - 1, 1);
    const startIndex = start.getFullYear() * 12 + start.getMonth();
    const targetIndex = target.getFullYear() * 12 + target.getMonth();
    const endIndex = startIndex + total - 1;
    return targetIndex >= startIndex && targetIndex <= endIndex;
  });
}

export function metrics(tx: Transaction[], cards: Card[], settings: Settings, year: number, month: number) {
  const monthTx = monthlyTransactions(tx, year, month);
  const income = monthTx.filter(t => t.type === "Entrada").reduce((a,t) => a + t.amount, 0);
  const expenses = monthTx.filter(t => t.type === "Saída").reduce((a,t) => a + installmentAmount(t), 0);
  const investments = monthTx.filter(t => t.type === "Investimento").reduce((a,t) => a + t.amount, 0);
  const cardSpend = monthTx.filter(t => t.type === "Saída" && t.paymentMethod === "Cartão de crédito")
    .reduce((a,t) => a + installmentAmount(t), 0);
  const totalLimit = cards.reduce((a,c) => a + c.limit, 0);
  return {
    income: income || settings.salaryGross * (1 - settings.inssPct) + settings.otherMonthlyIncome,
    expenses, investments,
    saved: Math.max(0, income - expenses - investments),
    available: income - expenses - investments,
    cardSpend,
    totalLimit,
    usedLimit: cardSpend,
    availableLimit: Math.max(0, totalLimit - cardSpend),
  };
}

export function installmentAmount(t: Transaction) {
  return (t.totalInstallments && t.totalInstallments > 1)
    ? t.amount / t.totalInstallments
    : t.amount;
}

export function goalProgress(g: Goal) {
  return g.targetAmount > 0 ? Math.min(1, g.currentAmount / g.targetAmount) : 0;
}

export function estimateInvestment(i: Investment, cdiAnnualPct: number) {
  const annual = i.annualRatePct != null ? i.annualRatePct / 100 : ((cdiAnnualPct / 100) * (i.cdiPct ?? 100) / 100);
  const months = i.termMonths ?? 12;
  const monthly = Math.pow(1 + annual, 1/12) - 1;
  let balance = i.initialAmount;
  for (let m = 0; m < months; m++) balance = balance * (1 + monthly) + i.monthlyContribution;
  const contributed = i.initialAmount + i.monthlyContribution * months;
  return { contributed, estimatedYield: balance - contributed, gross: balance, net: balance };
}

export type TransactionType =
  | "Entrada"
  | "Saída"
  | "Investimento"
  | "Transferência"
  | "Pagamento de cartão";

export type PaymentMethod =
  | "Cartão de crédito"
  | "Débito"
  | "Pix"
  | "Boleto"
  | "Dinheiro"
  | "Transferência";

export interface Settings {
  id?: string;
  salaryGross: number;
  inssPct: number;
  payrollOtherDiscounts: number;
  firstPaymentPct: number;
  firstPaymentDay: number;
  secondPaymentBusinessDays: number;
  otherMonthlyIncome: number;
  variableBudget: number;
  cdiAnnualPct: number;
  currency: string;
}

export interface Transaction {
  id?: string;
  date: string;
  description: string;
  category: string;
  subcategory?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  cardId?: string;
  type: TransactionType;
  currentInstallment?: number;
  totalInstallments?: number;
  firstInstallmentDate?: string;
  notes?: string;
  accountId?: string;
}

export interface Card {
  id?: string;
  name: string;
  limit: number;
  closingDay: number;
  dueDay: number;
}

export interface Goal {
  id?: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  monthlyContribution: number;
  objective?: string;
  notes?: string;
}

export interface Investment {
  id?: string;
  name: string;
  institution: string;
  type: string;
  initialAmount: number;
  currentAmount?: number;
  monthlyContribution: number;
  cdiPct?: number;
  annualRatePct?: number;
  termMonths?: number;
  objective?: string;
}

export interface RecurringExpense {
  id?: string;
  name: string;
  amount: number;
  category: string;
  type: "Fixa" | "Variável" | "Parcelada" | "Recorrente";
  frequency: "Mensal" | "Semanal" | "Anual";
  dueDay?: number;
  paymentMethod: PaymentMethod | string;
  nextDate: string;
  active: boolean;
  notes?: string;
}

export interface Category {
  id?: string;
  name: string;
  subcategories: string[];
}

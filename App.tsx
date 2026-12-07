import { useEffect, useState } from "react";
import { assertAppwriteConfig, TABLES } from "./lib_appwrite";
import { currentUser, logout } from "./service_auth";
import {
  createUserRow,
  listRowsByUser,
  updateRow,
  deleteRow,
} from "./service_db";

import Layout from "./component_Layout";
import Auth from "./page_Auth";
import Dashboard from "./page_Dashboard";
import Transactions from "./page_Transactions";
import Cards from "./page_Cards";
import Investments from "./page_Investments";
import Goals from "./page_Goals";
import Recurring from "./page_Recurring";
import Settings from "./page_Settings";

import type {
  Card,
  Goal,
  Investment,
  RecurringExpense,
  Settings as SettingsType,
  Transaction,
  TransactionType,
} from "./domain_types";

const RECURRING_TABLE = TABLES.recurring;
const USER_SETTINGS_TABLE = TABLES.userSettings;

const defaultSettings: SettingsType = {
  salaryGross: 0,
  inssPct: 0.09,
  payrollOtherDiscounts: 0,
  firstPaymentPct: 0.4,
  firstPaymentDay: 20,
  secondPaymentBusinessDays: 5,
  otherMonthlyIncome: 0,
  variableBudget: 0,
  cdiAnnualPct: 0.15,
  currency: "BRL",
};

const TYPE_MARKER = "[[tipoLancamento:";

function typeToDatabase(type: TransactionType): string {
  switch (type) {
    case "Entrada":
      return "income";

    case "Saída":
    case "Investimento":
      return "expense";

    case "Transferência":
    case "Pagamento de cartão":
      return "transfer";

    default:
      throw new Error("Tipo de lançamento inválido.");
  }
}

function typeFromDatabase(type: string): TransactionType {
  switch (type) {
    case "income":
      return "Entrada";

    case "expense":
      return "Saída";

    case "transfer":
      return "Transferência";

    case "Entrada":
    case "Saída":
    case "Investimento":
    case "Transferência":
    case "Pagamento de cartão":
      return type;

    default:
      return "Saída";
  }
}

function notesToDatabase(
  notes: string | undefined,
  type: TransactionType
): string {
  const cleanNotes = (notes || "").replace(
    /\[\[tipoLancamento:(Investimento|Pagamento de cartão)\]\]\s*/g,
    ""
  ).trim();

  if (
    type === "Investimento" ||
    type === "Pagamento de cartão"
  ) {
    return `${TYPE_MARKER}${type}]]${cleanNotes ? ` ${cleanNotes}` : ""}`;
  }

  return cleanNotes;
}

function transactionTypeFromRow(row: any): TransactionType {
  const notes = String(row.notes || "");

  const marker = notes.match(
    /\[\[tipoLancamento:(Investimento|Pagamento de cartão)\]\]/
  );

  if (marker) {
    return marker[1] as TransactionType;
  }

  return typeFromDatabase(String(row.type || ""));
}

function notesFromDatabase(notes: string | undefined): string {
  return String(notes || "")
    .replace(
      /\[\[tipoLancamento:(Investimento|Pagamento de cartão)\]\]\s*/g,
      ""
    )
    .trim();
}

function frequencyFromDatabase(
  value: string
): RecurringExpense["frequency"] {
  if (value === "weekly") return "Semanal";
  if (value === "yearly") return "Anual";
  return "Mensal";
}

function frequencyToDatabase(
  value: RecurringExpense["frequency"]
): string {
  if (value === "Semanal") return "weekly";
  if (value === "Anual") return "yearly";
  return "monthly";
}

function recurringFromDatabase(row: any): RecurringExpense {
  const date = row.nextDate ? new Date(row.nextDate) : null;

  return {
    id: row.$id,
    name: row.description,
    amount: Number(row.amount),
    category: row.category,
    account: row.account,
    frequency: frequencyFromDatabase(row.frequency),
    nextDate: row.nextDate,
    dueDay: date ? date.getDate() : undefined,
    type: "Fixa",
    active: Boolean(row.active),
  };
}

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState("dashboard");

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [recurring, setRecurring] = useState<RecurringExpense[]>([]);
  const [settings, setSettings] = useState(defaultSettings);

  async function loadData(u: any) {
    const [
      tx,
      c,
      inv,
      g,
      r,
      s,
    ] = await Promise.all([
      listRowsByUser<any>(TABLES.transactions, u.$id),
      listRowsByUser<Card>(TABLES.cards, u.$id),
      listRowsByUser<Investment>(TABLES.investments, u.$id),
      listRowsByUser<Goal>(TABLES.goals, u.$id),
      listRowsByUser<any>(RECURRING_TABLE, u.$id),
      listRowsByUser<any>(USER_SETTINGS_TABLE, u.$id),
    ]);

    setTransactions(tx.map((row: any) => ({
      id: row.$id,
      description: row.description,
      amount: Number(row.amount || 0),
      type: transactionTypeFromRow(row),
      category: row.category || "",
      date: row.date ? String(row.date).slice(0, 10) : "",
      paymentMethod: row.account || "Pix",
      accountId: row.account || undefined,
      notes: notesFromDatabase(row.notes),
      currentInstallment: Number(row.installment || 1),
      totalInstallments: Number(row.totalInstallments || 1),
      cardId: row.cardId || undefined,
    })));

    setCards(c.map((row: any) => ({
      id: row.$id,
      name: row.name,
      limit: Number(row.limit || 0),
      closingDay: Number(row.closingDay || 1),
      dueDay: Number(row.dueDay || 1),
    })));

    setInvestments(inv.map((row: any) => ({
      id: row.$id,
      name: row.name,
      type: row.type || "",
      institution: "",
      initialAmount: Number(row.initialAmount || 0),
      monthlyContribution: Number(row.monthlyContribution || 0),
      annualRatePct: Number(row.annualRate || 0),
      cdiPct: Number(row.percentageCdi || 0),
      termMonths: Number(row.projectionMonths || 0),
      objective: "",
    })));

    setGoals(g.map((row: any) => ({
      id: row.$id,
      name: row.name,
      targetAmount: Number(row.targetAmount || 0),
      currentAmount: Number(row.currentAmount || 0),
      deadline: row.deadline || undefined,
      objective: row.category || "",
      monthlyContribution: 0,
    })));

    setRecurring(r.map(recurringFromDatabase));

    if (s[0]) {
      setSettings({
        ...defaultSettings,
        salaryGross: Number(s[0].salaryGross || 0),
        inssPct: Number(s[0].inssPct ?? defaultSettings.inssPct),
        payrollOtherDiscounts: Number(s[0].payrollOtherDiscounts || 0),
        firstPaymentPct: Number(s[0].firstPaymentPct ?? defaultSettings.firstPaymentPct),
        firstPaymentDay: Number(s[0].firstPaymentDay ?? defaultSettings.firstPaymentDay),
        secondPaymentBusinessDays: Number(s[0].secondPaymentBusinessDays ?? defaultSettings.secondPaymentBusinessDays),
        otherMonthlyIncome: Number(s[0].otherMonthlyIncome || 0),
        variableBudget: Number(s[0].variableBudget || 0),
        cdiAnnualPct: Number(s[0].cdiAnnualPct ?? defaultSettings.cdiAnnualPct),
        currency: s[0].currency || "BRL",
        id: s[0].$id,
      });
    }
  }

  useEffect(() => {
    (async () => {
      try {
        assertAppwriteConfig();

        const u = await currentUser();

        if (u) {
          setUser(u);
          await loadData(u);
        }
      } catch (e) {
        console.error("Erro ao carregar aplicação:", e);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  async function addTx(t: Transaction) {
    const savedNotes = notesToDatabase(t.notes, t.type);

    const r = await createUserRow(
      TABLES.transactions,
      user.$id,
      {
        description: t.description,
        amount: Number(t.amount),
        type: typeToDatabase(t.type),
        category: t.category,
        date: new Date(t.date).toISOString(),
        account: t.paymentMethod || "Pix",
        notes: savedNotes,
        installment: Number(t.currentInstallment || 1),
        totalInstallments: Number(t.totalInstallments || 1),
        installmentId: "",
        cardId: t.cardId || "",
      }
    );

    setTransactions((current) => [...current, {
      id: r.$id,
      description: t.description,
      amount: Number(t.amount),
      type: t.type,
      category: t.category,
      date: t.date,
      paymentMethod: t.paymentMethod,
      cardId: t.cardId,
      totalInstallments: Number(t.totalInstallments || 1),
      currentInstallment: 1,
      notes: t.notes,
    }]);
  }

  async function addCard(c: Card) {
    const r = await createUserRow(
      TABLES.cards,
      user.$id,
      {
        name: c.name,
        brand: (c as any).brand || "",
        limit: Number(c.limit),
        closingDay: Number(c.closingDay),
        dueDay: Number(c.dueDay),
        currentBill: 0,
        previousBill: 0,
        active: true,
      }
    );

    setCards((current) => [...current, {
      id: r.$id,
      name: c.name,
      limit: Number(c.limit),
      closingDay: Number(c.closingDay),
      dueDay: Number(c.dueDay),
    }]);
  }

  async function updateCard(id: string, c: Card) {
    if (!id) throw new Error("Identificador do cartão não encontrado.");

    const payload = {
      name: c.name.trim(),
      limit: Number(c.limit),
      closingDay: Number(c.closingDay),
      dueDay: Number(c.dueDay),
    };

    await updateRow(TABLES.cards, id, payload);

    setCards(current =>
      current.map(card =>
        card.id === id ? { ...card, ...payload } : card
      )
    );
  }

  async function deleteCard(id: string) {
    if (!id) throw new Error("Identificador do cartão não encontrado.");

    if (transactions.some(tx => tx.cardId === id)) {
      throw new Error(
        "Este cartão possui lançamentos vinculados. Remova ou altere esses lançamentos antes de excluir o cartão."
      );
    }

    await deleteRow(TABLES.cards, id);

    setCards(current =>
      current.filter(card => card.id !== id)
    );
  }

  async function updateTx(id: string, t: Transaction) {
    if (!id) throw new Error("Identificador do lançamento não encontrado.");

    const payload = {
      description: t.description,
      amount: Number(t.amount),
      type: typeToDatabase(t.type),
      category: t.category,
      date: new Date(t.date).toISOString(),
      account: t.paymentMethod || "Pix",
      notes: notesToDatabase(t.notes, t.type),
      installment: Number(t.currentInstallment || 1),
      totalInstallments: Number(t.totalInstallments || 1),
      cardId: t.cardId || "",
    };

    await updateRow(TABLES.transactions, id, payload);

    setTransactions(current =>
      current.map(tx =>
        tx.id === id
          ? { ...t, id, amount: Number(t.amount) }
          : tx
      )
    );
  }

  async function addInv(i: Investment) {
    const r = await createUserRow(
      TABLES.investments,
      user.$id,
      {
        name: i.name,
        type: i.type,
        initialAmount: Number(i.initialAmount || 0),
        currentAmount: Number(i.initialAmount || 0),
        monthlyContribution: Number(i.monthlyContribution || 0),
        annualRate: Number(i.annualRatePct || 0),
        percentageCdi: Number(i.cdiPct || 0),
        projectionMonths: Number(i.termMonths || 0),
        goalAmount: 0,
      }
    );

    setInvestments((current) => [...current, {
      id: r.$id,
      name: i.name,
      institution: "",
      type: i.type,
      initialAmount: Number(i.initialAmount || 0),
      monthlyContribution: Number(i.monthlyContribution || 0),
      annualRatePct: Number(i.annualRatePct || 0),
      cdiPct: Number(i.cdiPct || 0),
      termMonths: Number(i.termMonths || 0),
      objective: i.objective,
    }]);
  }

  async function updateInvestment(id: string, i: Investment) {
    if (!id) throw new Error("Identificador do investimento não encontrado.");

    const payload = {
      name: i.name.trim(),
      type: i.type,
      initialAmount: Number(i.initialAmount || 0),
      monthlyContribution: Number(i.monthlyContribution || 0),
      annualRate: Number(i.annualRatePct || 0),
      percentageCdi: Number(i.cdiPct || 0),
      projectionMonths: Number(i.termMonths || 0),
    };

    await updateRow(TABLES.investments, id, payload);

    setInvestments(current =>
      current.map(item =>
        item.id === id ? { ...i, id } : item
      )
    );
  }

  async function deleteInvestment(id: string) {
    if (!id) throw new Error("Identificador do investimento não encontrado.");

    await deleteRow(TABLES.investments, id);

    setInvestments(current =>
      current.filter(item => item.id !== id)
    );
  }

  async function addGoal(g: Goal) {
    const r = await createUserRow(
      TABLES.goals,
      user.$id,
      {
        name: g.name,
        targetAmount: Number(g.targetAmount),
        currentAmount: Number(g.currentAmount),
        deadline: g.deadline
          ? new Date(g.deadline).toISOString()
          : null,
        category: g.objective || "",
        active: true,
      }
    );

    setGoals((current) => [...current, {
      id: r.$id,
      name: g.name,
      targetAmount: Number(g.targetAmount),
      currentAmount: Number(g.currentAmount),
      deadline: g.deadline,
      objective: g.objective,
      monthlyContribution: 0,
    }]);
  }

  async function updateGoal(id: string, g: Goal) {
    if (!id) {
      throw new Error("Identificador da meta não encontrado.");
    }

    const payload = {
      name: g.name,
      targetAmount: Number(g.targetAmount),
      currentAmount: Number(g.currentAmount),
      deadline: g.deadline
        ? new Date(g.deadline).toISOString()
        : null,
      category: g.objective || "",
    };

    await updateRow(TABLES.goals, id, payload);

    setGoals((current) =>
      current.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              name: g.name,
              targetAmount: Number(g.targetAmount),
              currentAmount: Number(g.currentAmount),
              deadline: g.deadline,
              objective: g.objective || "",
              monthlyContribution: 0,
            }
          : goal
      )
    );
  }

  async function deleteGoal(id: string) {
    if (!id) {
      throw new Error("Identificador da meta não encontrado.");
    }

    await deleteRow(TABLES.goals, id);

    setGoals((current) =>
      current.filter((goal) => goal.id !== id)
    );
  }

  async function addRecurring(item: RecurringExpense) {
    const payload = {
      description: item.name.trim(),
      amount: Number(item.amount),
      category: item.category,
      account: item.account.trim(),
      frequency: frequencyToDatabase(item.frequency),
      nextDate: item.nextDate,
      active: item.active,
    };

    if (!payload.description) {
      throw new Error("Informe o nome da despesa.");
    }

    if (!payload.account) {
      throw new Error("Informe a conta vinculada.");
    }

    if (!payload.nextDate) {
      throw new Error("Informe o próximo vencimento.");
    }

    const saved = await createUserRow(
      RECURRING_TABLE,
      user.$id,
      payload
    );

    setRecurring((current) => [
      ...current,
      recurringFromDatabase(saved),
    ]);
  }

  async function updateRecurring(id: string, item: RecurringExpense) {
    if (!id) throw new Error("Identificador da despesa não encontrado.");

    const payload = {
      description: item.name.trim(),
      amount: Number(item.amount),
      category: item.category,
      account: item.account.trim(),
      frequency: frequencyToDatabase(item.frequency),
      nextDate: item.nextDate,
      active: item.active,
    };

    await updateRow(RECURRING_TABLE, id, payload);

    setRecurring(current =>
      current.map(row =>
        row.id === id ? { ...item, id } : row
      )
    );
  }

  async function deleteRecurring(id: string) {
    if (!id) throw new Error("Identificador da despesa não encontrado.");

    await deleteRow(RECURRING_TABLE, id);

    setRecurring(current =>
      current.filter(row => row.id !== id)
    );
  }

  async function saveSettings(s: SettingsType) {
    const payload = {
      salaryGross: Number(s.salaryGross) || 0,
      inssPct: Number(s.inssPct) || 0,
      payrollOtherDiscounts: Number(s.payrollOtherDiscounts) || 0,
      firstPaymentPct: Number(s.firstPaymentPct) || 0,
      firstPaymentDay: Number(s.firstPaymentDay) || 0,
      secondPaymentBusinessDays: Number(s.secondPaymentBusinessDays) || 0,
      otherMonthlyIncome: Number(s.otherMonthlyIncome) || 0,
      variableBudget: Number(s.variableBudget) || 0,
      cdiAnnualPct: Number(s.cdiAnnualPct) || 0,
      currency: s.currency || "BRL",
    };

    const existing = settings.id;
    let saved: any;

    if (existing) {
      saved = await updateRow(USER_SETTINGS_TABLE, existing, payload);
    } else {
      saved = await createUserRow(USER_SETTINGS_TABLE, user.$id, payload);
    }

    setSettings({ ...payload, id: saved.$id });
  }

  async function deleteTx(id: string) {
    await deleteRow(TABLES.transactions, id);

    setTransactions((current) =>
      current.filter((t) => t.id !== id)
    );
  }

  if (!ready) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          carregando…
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Auth
        onSuccess={async () => {
          const u = await currentUser();

          if (u) {
            setUser(u);
            await loadData(u);
          }
        }}
      />
    );
  }

  let content: any;

  const props = {
    transactions,
    cards,
    investments,
    goals,
    recurring,
    settings,
  };

  if (page === "dashboard") {
    content = <Dashboard {...props} />;
  }

  if (page === "transactions") {
    content = (
      <Transactions
        transactions={transactions}
        cards={cards}
        onAdd={addTx}
        onUpdate={updateTx}
        onDelete={deleteTx}
      />
    );
  }

  if (page === "cards") {
    content = (
      <Cards
        cards={cards}
        transactions={transactions}
        onAdd={addCard}
        onUpdate={updateCard}
        onDelete={deleteCard}
      />
    );
  }

  if (page === "investments") {
    content = (
      <Investments
        items={investments}
        settings={settings}
        onAdd={addInv}
        onUpdate={updateInvestment}
        onDelete={deleteInvestment}
      />
    );
  }

  if (page === "goals") {
    content = (
      <Goals
        goals={goals}
        onAdd={addGoal}
        onUpdate={updateGoal}
        onDelete={deleteGoal}
      />
    );
  }

  if (page === "recurring") {
    content = (
      <Recurring
        items={recurring}
        onAdd={addRecurring}
        onUpdate={updateRecurring}
        onDelete={deleteRecurring}
      />
    );
  }

  if (page === "settings") {
    content = (
      <Settings
        settings={settings}
        onSave={saveSettings}
      />
    );
  }

  return (
    <Layout
      page={page}
      setPage={setPage}
      onLogout={async () => {
        await logout();
        setUser(null);
      }}
    >
      {content}
    </Layout>
  );
}

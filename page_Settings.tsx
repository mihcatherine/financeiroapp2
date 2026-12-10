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
    variableBudget: 500,
    cdiAnnualPct: 0.15,
    currency: "BRL",
};

const TYPE_MARKER = "[[tipoLancamento:";
const INSTALLMENT_DATE_MARKER = "[[primeiraParcela:";

function dateToISOString(value?: string): string | null {
    if (!value) return null;

    const normalized = value.slice(0, 10);
    const date = new Date(`${normalized}T12:00:00`);

    if (Number.isNaN(date.getTime())) {
        throw new Error("Data inválida.");
    }

    return date.toISOString();
}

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
            return type as TransactionType;

        default:
            return "Saída";
    }
}

function notesToDatabase(
    notes: string | undefined,
    type: TransactionType,
    firstInstallmentDate?: string
): string {
    let cleanNotes = String(notes || "");

    cleanNotes = cleanNotes
        .replace(
            /\[\[tipoLancamento:(Investimento|Pagamento de cartão)\]\]\s*/g,
            ""
        )
        .replace(
            /\[\[primeiraParcela:\d{4}-\d{2}-\d{2}\]\]\s*/g,
            ""
        )
        .trim();

    const markers: string[] = [];

    if (
        type === "Investimento" ||
        type === "Pagamento de cartão"
    ) {
        markers.push(`${TYPE_MARKER}${type}]]`);
    }

    if (firstInstallmentDate) {
        markers.push(
            `${INSTALLMENT_DATE_MARKER}${firstInstallmentDate.slice(0, 10)}]]`
        );
    }

    return [...markers, cleanNotes]
        .filter(Boolean)
        .join(" ");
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

function firstInstallmentDateFromNotes(
    notes: string | undefined
): string | undefined {
    const match = String(notes || "").match(
        /\[\[primeiraParcela:(\d{4}-\d{2}-\d{2})\]\]/
    );

    return match?.[1];
}

function notesFromDatabase(notes: string | undefined): string {
    return String(notes || "")
        .replace(
            /\[\[tipoLancamento:(Investimento|Pagamento de cartão)\]\]\s*/g,
            ""
        )
        .replace(
            /\[\[primeiraParcela:\d{4}-\d{2}-\d{2}\]\]\s*/g,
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
    const date = row.nextDate
        ? new Date(row.nextDate)
        : null;

    return {
        id: row.$id,
        name: row.description || "",
        amount: Number(row.amount || 0),
        category: row.category || "",

        // O campo antigo account continua sendo utilizado no banco.
        // O valor original é preservado para não alterar registros antigos.
        paymentMethod: (row.account || "Pix") as RecurringExpense["paymentMethod"],

        frequency: frequencyFromDatabase(row.frequency),
        nextDate: row.nextDate
            ? String(row.nextDate).slice(0, 10)
            : "",
        dueDay:
            date && !Number.isNaN(date.getTime())
                ? date.getDate()
                : undefined,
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

    const [settings, setSettings] = useState<SettingsType>({
        ...defaultSettings,
    });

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
            listRowsByUser<any>(TABLES.cards, u.$id),
            listRowsByUser<any>(TABLES.investments, u.$id),
            listRowsByUser<any>(TABLES.goals, u.$id),
            listRowsByUser<any>(RECURRING_TABLE, u.$id),
            listRowsByUser<any>(USER_SETTINGS_TABLE, u.$id),
        ]);

        setTransactions(
            tx.map((row: any) => {
                const notes = String(row.notes || "");

                return {
                    id: row.$id,
                    description: row.description || "",
                    amount: Number(row.amount || 0),
                    type: transactionTypeFromRow(row),
                    category: row.category || "",
                    date: row.date
                        ? String(row.date).slice(0, 10)
                        : "",
                    paymentMethod: row.account || "Pix",
                    accountId: row.account || undefined,
                    notes: notesFromDatabase(notes),
                    currentInstallment: Number(row.installment || 1),
                    totalInstallments: Number(row.totalInstallments || 1),
                    firstInstallmentDate:
                        firstInstallmentDateFromNotes(notes) ||
                        (row.date ? String(row.date).slice(0, 10) : undefined),
                    cardId: row.cardId || undefined,
                };
            })
        );

        setCards(
            c.map((row: any) => ({
                id: row.$id,
                name: row.name || "",
                limit: Number(row.limit || 0),
                closingDay: Number(row.closingDay || 1),
                dueDay: Number(row.dueDay || 1),
            }))
        );

        setInvestments(
            inv.map((row: any) => ({
                id: row.$id,
                name: row.name || "",
                type: row.type || "",
                institution: "",
                initialAmount: Number(row.initialAmount || 0),
                currentAmount: Number(
                    row.currentAmount ?? row.initialAmount ?? 0
                ),
                monthlyContribution: Number(row.monthlyContribution || 0),
                annualRatePct: Number(row.annualRate || 0),
                cdiPct: Number(row.percentageCdi ?? 100),
                termMonths: Number(row.projectionMonths || 0),
                objective: "",
            }))
        );

        setGoals(
            g.map((row: any) => ({
                id: row.$id,
                name: row.name || "",
                targetAmount: Number(row.targetAmount || 0),
                currentAmount: Number(row.currentAmount || 0),
                deadline: row.deadline
                    ? String(row.deadline).slice(0, 10)
                    : undefined,
                objective: row.category || "",
                monthlyContribution: 0,
            }))
        );

        setRecurring(r.map(recurringFromDatabase));

        if (s[0]) {
            setSettings({
                ...defaultSettings,
                salaryGross: Number(s[0].salaryGross || 0),
                inssPct: Number(
                    s[0].inssPct ?? defaultSettings.inssPct
                ),
                payrollOtherDiscounts: Number(
                    s[0].payrollOtherDiscounts || 0
                ),
                firstPaymentPct: Number(
                    s[0].firstPaymentPct ?? defaultSettings.firstPaymentPct
                ),
                firstPaymentDay: Number(
                    s[0].firstPaymentDay ?? defaultSettings.firstPaymentDay
                ),
                secondPaymentBusinessDays: Number(
                    s[0].secondPaymentBusinessDays ??
                    defaultSettings.secondPaymentBusinessDays
                ),
                otherMonthlyIncome: Number(
                    s[0].otherMonthlyIncome || 0
                ),
                variableBudget: Number(
                    s[0].variableBudget ?? defaultSettings.variableBudget
                ),
                cdiAnnualPct: Number(
                    s[0].cdiAnnualPct ?? defaultSettings.cdiAnnualPct
                ),
                currency: s[0].currency || "BRL",
                id: s[0].$id,
            });
        } else {
            setSettings({ ...defaultSettings });
        }
    }

    useEffect(() => {
        (async () => {
            try {
                assertAppwriteConfig();

                const authenticatedUser = await currentUser();

                if (authenticatedUser) {
                    setUser(authenticatedUser);
                    await loadData(authenticatedUser);
                }
            } catch (error) {
                console.error("Erro ao carregar aplicação:", error);
            } finally {
                setReady(true);
            }
        })();
    }, []);

    // LANÇAMENTOS

    async function addTx(transaction: Transaction) {
        const firstDate =
            transaction.firstInstallmentDate || transaction.date;

        const savedNotes = notesToDatabase(
            transaction.notes,
            transaction.type,
            firstDate
        );

        const saved = await createUserRow(
            TABLES.transactions,
            user.$id,
            {
                description: transaction.description,
                amount: Number(transaction.amount),
                type: typeToDatabase(transaction.type),
                category: transaction.category || "",
                date: dateToISOString(transaction.date),
                account: transaction.paymentMethod || "Pix",
                notes: savedNotes,
                installment: Number(transaction.currentInstallment || 1),
                totalInstallments: Number(transaction.totalInstallments || 1),
                installmentId: "",
                cardId: transaction.cardId || "",
            }
        );

        setTransactions((current) => [
            ...current,
            {
                ...transaction,
                id: saved.$id,
                amount: Number(transaction.amount),
                firstInstallmentDate: firstDate,
            },
        ]);
    }

    async function updateTx(
        id: string,
        transaction: Transaction
    ) {
        if (!id) {
            throw new Error("Identificador do lançamento não encontrado.");
        }

        const firstDate =
            transaction.firstInstallmentDate || transaction.date;

        const payload = {
            description: transaction.description,
            amount: Number(transaction.amount),
            type: typeToDatabase(transaction.type),
            category: transaction.category || "",
            date: dateToISOString(transaction.date),
            account: transaction.paymentMethod || "Pix",
            notes: notesToDatabase(
                transaction.notes,
                transaction.type,
                firstDate
            ),
            installment: Number(transaction.currentInstallment || 1),
            totalInstallments: Number(transaction.totalInstallments || 1),
            cardId: transaction.cardId || "",
        };

        await updateRow(TABLES.transactions, id, payload);

        setTransactions((current) =>
            current.map((item) =>
                item.id === id
                    ? {
                        ...transaction,
                        id,
                        firstInstallmentDate: firstDate,
                    }
                    : item
            )
        );
    }

    async function deleteTx(id: string) {
        if (!id) {
            throw new Error("Identificador do lançamento não encontrado.");
        }

        await deleteRow(TABLES.transactions, id);

        setTransactions((current) =>
            current.filter((item) => item.id !== id)
        );
    }

    // CARTÕES

    async function addCard(card: Card) {
        const saved = await createUserRow(
            TABLES.cards,
            user.$id,
            {
                name: card.name.trim(),
                brand: "",
                limit: Number(card.limit),
                closingDay: Number(card.closingDay),
                dueDay: Number(card.dueDay),
                currentBill: 0,
                previousBill: 0,
                active: true,
            }
        );

        setCards((current) => [
            ...current,
            {
                ...card,
                id: saved.$id,
            },
        ]);
    }

    async function updateCard(id: string, card: Card) {
        if (!id) {
            throw new Error("Identificador do cartão não encontrado.");
        }

        const payload = {
            name: card.name.trim(),
            limit: Number(card.limit),
            closingDay: Number(card.closingDay),
            dueDay: Number(card.dueDay),
        };

        await updateRow(TABLES.cards, id, payload);

        setCards((current) =>
            current.map((item) =>
                item.id === id
                    ? { ...item, ...payload }
                    : item
            )
        );
    }

    async function deleteCard(id: string) {
        if (!id) {
            throw new Error("Identificador do cartão não encontrado.");
        }

        const hasTransactions = transactions.some(
            (transaction) => transaction.cardId === id
        );

        if (hasTransactions) {
            throw new Error(
                "Este cartão possui lançamentos vinculados. Altere ou remova esses lançamentos antes de excluir o cartão."
            );
        }

        await deleteRow(TABLES.cards, id);

        setCards((current) =>
            current.filter((item) => item.id !== id)
        );
    }

    // INVESTIMENTOS

    async function addInv(investment: Investment) {
        const initialAmount = Number(investment.initialAmount || 0);

        const saved = await createUserRow(
            TABLES.investments,
            user.$id,
            {
                name: investment.name.trim(),
                type: investment.type,
                initialAmount,
                currentAmount: initialAmount,
                monthlyContribution: Number(
                    investment.monthlyContribution || 0
                ),
                annualRate: Number(investment.annualRatePct || 0),
                percentageCdi: Number(investment.cdiPct ?? 100),
                projectionMonths: Number(investment.termMonths || 0),
                goalAmount: 0,
            }
        );

        setInvestments((current) => [
            ...current,
            {
                ...investment,
                id: saved.$id,
                initialAmount,
                currentAmount: initialAmount,
            },
        ]);
    }

    async function updateInvestment(
        id: string,
        investment: Investment
    ) {
        if (!id) {
            throw new Error("Identificador do investimento não encontrado.");
        }

        const payload = {
            name: investment.name.trim(),
            type: investment.type,
            initialAmount: Number(investment.initialAmount || 0),
            monthlyContribution: Number(
                investment.monthlyContribution || 0
            ),
            annualRate: Number(investment.annualRatePct || 0),
            percentageCdi: Number(investment.cdiPct ?? 100),
            projectionMonths: Number(investment.termMonths || 0),
        };

        await updateRow(TABLES.investments, id, payload);

        setInvestments((current) =>
            current.map((item) =>
                item.id === id
                    ? {
                        ...item,
                        ...investment,
                        ...payload,
                        id,
                        currentAmount: item.currentAmount,
                    }
                    : item
            )
        );
    }

    async function deleteInvestment(id: string) {
        if (!id) {
            throw new Error("Identificador do investimento não encontrado.");
        }

        await deleteRow(TABLES.investments, id);

        setInvestments((current) =>
            current.filter((item) => item.id !== id)
        );
    }

    // METAS

    async function addGoal(goal: Goal) {
        const saved = await createUserRow(
            TABLES.goals,
            user.$id,
            {
                name: goal.name.trim(),
                targetAmount: Number(goal.targetAmount),
                currentAmount: Number(goal.currentAmount),
                deadline: dateToISOString(goal.deadline),
                category: goal.objective || "",
                active: true,
            }
        );

        setGoals((current) => [
            ...current,
            {
                ...goal,
                id: saved.$id,
            },
        ]);
    }

    async function updateGoal(id: string, goal: Goal) {
        if (!id) {
            throw new Error("Identificador da meta não encontrado.");
        }

        const payload = {
            name: goal.name.trim(),
            targetAmount: Number(goal.targetAmount),
            currentAmount: Number(goal.currentAmount),
            deadline: dateToISOString(goal.deadline),
            category: goal.objective || "",
        };

        await updateRow(TABLES.goals, id, payload);

        setGoals((current) =>
            current.map((item) =>
                item.id === id
                    ? {
                        ...item,
                        ...goal,
                        ...payload,
                        id,
                        deadline: goal.deadline,
                    }
                    : item
            )
        );
    }

    async function deleteGoal(id: string) {
        if (!id) {
            throw new Error("Identificador da meta não encontrado.");
        }

        await deleteRow(TABLES.goals, id);

        setGoals((current) =>
            current.filter((item) => item.id !== id)
        );
    }

    // DESPESAS RECORRENTES

    async function addRecurring(item: RecurringExpense) {
        const payload = {
            description: item.name.trim(),
            amount: Number(item.amount),
            category: item.category || "",

            // Mantém o atributo account já existente no Appwrite.
            account: String(item.paymentMethod || "").trim(),

            frequency: frequencyToDatabase(item.frequency),
            nextDate: dateToISOString(item.nextDate),
            active: item.active,
        };

        if (!payload.description) {
            throw new Error("Informe o nome da despesa.");
        }

        if (!payload.account) {
            throw new Error("Selecione a forma de pagamento.");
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

    async function updateRecurring(
        id: string,
        item: RecurringExpense
    ) {
        if (!id) {
            throw new Error("Identificador da despesa não encontrado.");
        }

        const payload = {
            description: item.name.trim(),
            amount: Number(item.amount),
            category: item.category || "",
            account: String(item.paymentMethod || "").trim(),
            frequency: frequencyToDatabase(item.frequency),
            nextDate: dateToISOString(item.nextDate),
            active: item.active,
        };

        if (!payload.description) {
            throw new Error("Informe o nome da despesa.");
        }

        if (!payload.account) {
            throw new Error("Selecione a forma de pagamento.");
        }

        if (!payload.nextDate) {
            throw new Error("Informe o próximo vencimento.");
        }

        await updateRow(
            RECURRING_TABLE,
            id,
            payload
        );

        setRecurring((current) =>
            current.map((row) =>
                row.id === id
                    ? {
                        ...item,
                        id,
                    }
                    : row
            )
        );
    }

    async function deleteRecurring(id: string) {
        if (!id) {
            throw new Error("Identificador da despesa não encontrado.");
        }

        await deleteRow(RECURRING_TABLE, id);

        setRecurring((current) =>
            current.filter((item) => item.id !== id)
        );
    }

    // CONFIGURAÇÕES

    async function saveSettings(value: SettingsType) {
        const payload = {
            salaryGross: Number(value.salaryGross) || 0,
            inssPct: Number(value.inssPct) || 0,
            payrollOtherDiscounts:
                Number(value.payrollOtherDiscounts) || 0,
            firstPaymentPct:
                Number(value.firstPaymentPct) || 0,
            firstPaymentDay:
                Number(value.firstPaymentDay) || 0,
            secondPaymentBusinessDays:
                Number(value.secondPaymentBusinessDays) || 0,
            otherMonthlyIncome:
                Number(value.otherMonthlyIncome) || 0,
            variableBudget:
                Number(value.variableBudget) || 0,
            cdiAnnualPct:
                Number(value.cdiAnnualPct) || 0,
            currency: value.currency || "BRL",
        };

        let saved: any;

        if (settings.id) {
            saved = await updateRow(
                USER_SETTINGS_TABLE,
                settings.id,
                payload
            );
        } else {
            saved = await createUserRow(
                USER_SETTINGS_TABLE,
                user.$id,
                payload
            );
        }

        setSettings({
            ...payload,
            id: saved.$id,
        });
    }

    // ESTADOS DE CARREGAMENTO E AUTENTICAÇÃO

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
                    const authenticatedUser = await currentUser();

                    if (authenticatedUser) {
                        setUser(authenticatedUser);
                        await loadData(authenticatedUser);
                    }
                }}
            />
        );
    }

    const props = {
        transactions,
        cards,
        investments,
        goals,
        recurring,
        settings,
    };

    let content: any = null;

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
                recurring={recurring}
                settings={settings}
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
                transactions={transactions}
                recurring={recurring}
                cards={cards}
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

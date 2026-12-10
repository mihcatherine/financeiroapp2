import { useMemo, useState, type FormEvent } from "react";

import type {
    Investment,
    Settings,
    Transaction,
    RecurringExpense,
    Card,
} from "./domain_types";

import {
    brl,
    day20Advance,
    day5SalaryBalance,
} from "./lib_format";

import {
    monthlyTransactions,
    recurringMonthlyAmount,
    projectedCardBudget,
} from "./domain_calculations";

type Props = {
    items: Investment[];
    settings: Settings;
    transactions: Transaction[];
    recurring: RecurringExpense[];
    cards: Card[];
    onAdd: (investment: Investment) => Promise<void>;
    onUpdate: (id: string, investment: Investment) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
};

const emptyInvestment = (): Partial<Investment> => ({
    name: "",
    institution: "",
    type: "CDB",
    initialAmount: 0,
    monthlyContribution: 0,
    annualRatePct: 0,
    cdiPct: 100,
    termMonths: 12,
    objective: "",
});

export default function Investments({
    items,
    settings,
    transactions,
    recurring,
    cards,
    onAdd,
    onUpdate,
    onDelete,
}: Props) {
    const [open, setOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<Partial<Investment>>(
        emptyInvestment()
    );
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    const currentMonthTransactions = useMemo(
        () =>
            monthlyTransactions(
                transactions,
                currentYear,
                currentMonth
            ),
        [transactions, currentYear, currentMonth]
    );

    // Investimentos efetivamente registrados pelo usuário.
    const actualMonthlyInvestments = currentMonthTransactions
        .filter(
            (transaction) => transaction.type === "Investimento"
        )
        .reduce(
            (total, transaction) =>
                total + Number(transaction.amount || 0),
            0
        );

    // Adiantamento integral do dia 20 reservado para investir.
    const reservedDay20 = day20Advance(settings);

    // Previsão mensal da fatura do cartão:
    // recorrentes pagas no crédito + orçamento variável.
    const cardForecast = projectedCardBudget(
        recurring,
        settings
    );

    // Compromissos recorrentes pagos fora do cartão.
    const nonCardCommitments = recurring.reduce(
        (total, item) => {
            if (!item.active) return total;

            if (item.paymentMethod === "Cartão de crédito") {
                return total;
            }

            return total + recurringMonthlyAmount(item);
        },
        0
    );

    // Saldo do salário recebido no dia 5.
    const salaryBalance = day5SalaryBalance(settings);

    // Sobra do dia 5 depois dos compromissos previstos.
    const remainingFromDay5 = Math.max(
        0,
        salaryBalance -
            nonCardCommitments -
            cardForecast
    );

    const day5CommitmentTotal =
        nonCardCommitments + cardForecast;

    const day5Deficit = Math.max(
        0,
        day5CommitmentTotal - salaryBalance
    );

    // Reserva projetada total, sem criar lançamentos reais.
    const totalReserved =
        reservedDay20 + remainingFromDay5;

    function startAdd() {
        setEditingId(null);
        setForm(emptyInvestment());
        setError("");
        setOpen(true);
    }

    function startEdit(item: Investment) {
        setEditingId(item.id || null);
        setForm({ ...item });
        setError("");
        setOpen(true);
    }

    function closeModal() {
        if (saving) return;

        setOpen(false);
        setEditingId(null);
        setForm(emptyInvestment());
        setError("");
    }

    async function save(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");

        if (!form.name?.trim()) {
            setError("Informe o nome do investimento.");
            return;
        }

        if (
            Number(form.initialAmount) < 0 ||
            Number(form.monthlyContribution) < 0
        ) {
            setError("Os valores não podem ser negativos.");
            return;
        }

        const investment: Investment = {
            id: editingId || undefined,
            name: form.name.trim(),
            institution: form.institution || "",
            type: form.type || "CDB",
            initialAmount: Number(form.initialAmount || 0),
            monthlyContribution: Number(
                form.monthlyContribution || 0
            ),
            annualRatePct: Number(form.annualRatePct || 0),
            cdiPct: Number(form.cdiPct ?? 100),
            termMonths: Number(form.termMonths || 0),
            objective: form.objective || "",
        };

        setSaving(true);

        try {
            if (editingId) {
                await onUpdate(editingId, investment);
            } else {
                await onAdd(investment);
            }

            setOpen(false);
            setEditingId(null);
            setForm(emptyInvestment());
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Não foi possível salvar o investimento."
            );
        } finally {
            setSaving(false);
        }
    }

    async function remove(item: Investment) {
        if (!item.id) return;

        const confirmed = window.confirm(
            `Deseja excluir o investimento "${item.name}"?`
        );

        if (!confirmed) return;

        setError("");

        try {
            await onDelete(item.id);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Não foi possível excluir o investimento."
            );
        }
    }

    const totalInvested = items.reduce(
        (total, item) =>
            total + Number(item.initialAmount || 0),
        0
    );

    const totalCurrentAmount = items.reduce(
        (total, item) =>
            total + Number(
                item.currentAmount ?? item.initialAmount ?? 0
            ),
        0
    );

    const totalMonthly = items.reduce(
        (total, item) =>
            total + Number(item.monthlyContribution || 0),
        0
    );

    const cdiAnnual =
        Number(settings.cdiAnnualPct || 0) * 100;

    return (
        <div>
            <header className="page-head">
                <div>
                    <h1>Investimentos</h1>
                    <p>
                        Acompanhe seus investimentos realizados e o dinheiro
                        reservado para os próximos aportes.
                    </p>
                </div>

                <button
                    className="primary"
                    type="button"
                    onClick={startAdd}
                >
                    + Novo investimento
                </button>
            </header>

            {error && !open && (
                <p role="alert" className="error-message">
                    {error}
                </p>
            )}

            <section className="panel">
                <h2>Planejamento dos aportes mensais</h2>

                <p>
                    Os valores abaixo são reservas projetadas. Eles não são
                    descontados do saldo real e não são registrados como
                    investimentos automaticamente.
                </p>

                <div className="stats-grid">
                    <section className="stat-card">
                        <span>Reserva do dia 20</span>
                        <strong>{brl(reservedDay20)}</strong>
                        <small>100% do adiantamento</small>
                    </section>

                    <section className="stat-card">
                        <span>Reserva do dia 5</span>
                        <strong>{brl(remainingFromDay5)}</strong>
                        <small>Saldo após os compromissos</small>
                    </section>

                    <section className="stat-card">
                        <span>Total reservado para investir</span>
                        <strong>{brl(totalReserved)}</strong>
                        <small>Projeção mensal</small>
                    </section>
                </div>

                <div className="dashboard-summary">
                    <div>
                        <span>Saldo salarial do dia 5</span>
                        <strong>{brl(salaryBalance)}</strong>
                    </div>

                    <div>
                        <span>Despesas recorrentes fora do cartão</span>
                        <strong>{brl(nonCardCommitments)}</strong>
                    </div>

                    <div>
                        <span>Previsão da fatura do cartão</span>
                        <strong>{brl(cardForecast)}</strong>
                    </div>
                </div>

                {day5Deficit > 0 && (
                    <p role="alert" className="error-message">
                        Os compromissos previstos ultrapassam o saldo do dia 5
                        em {brl(day5Deficit)}. Por isso, não há sobra desse
                        pagamento para reservar neste mês.
                    </p>
                )}
            </section>

            <section className="panel">
                <h2>Investimentos efetivamente realizados</h2>

                <div className="stats-grid">
                    <section className="stat-card">
                        <span>Patrimônio cadastrado</span>
                        <strong>{brl(totalCurrentAmount)}</strong>
                    </section>

                    <section className="stat-card">
                        <span>Aportes lançados neste mês</span>
                        <strong>{brl(actualMonthlyInvestments)}</strong>
                    </section>

                    <section className="stat-card">
                        <span>Aportes mensais cadastrados</span>
                        <strong>{brl(totalMonthly)}</strong>
                    </section>
                </div>

                <p>
                    <small>
                        Os aportes realizados são obtidos dos lançamentos
                        manuais do tipo Investimento. A reserva projetada
                        permanece separada desses valores.
                    </small>
                </p>
            </section>

            <div className="stats-grid">
                <section className="stat-card">
                    <span>Valor inicial cadastrado</span>
                    <strong>{brl(totalInvested)}</strong>
                </section>

                <section className="stat-card">
                    <span>Investimentos cadastrados</span>
                    <strong>{items.length}</strong>
                </section>

                <section className="stat-card">
                    <span>Cartões cadastrados</span>
                    <strong>{cards.length}</strong>
                </section>
            </div>

            <div className="card-grid">
                {items.map((item) => (
                    <section className="content-card" key={item.id}>
                        <div className="card-head">
                            <div>
                                <h3>{item.name}</h3>

                                <small>
                                    {item.type}
                                    {item.institution
                                        ? ` • ${item.institution}`
                                        : ""}
                                </small>
                            </div>
                        </div>

                        <div className="investment-details">
                            <div>
                                <small>Valor inicial</small>
                                <strong>
                                    {brl(Number(item.initialAmount || 0))}
                                </strong>
                            </div>

                            <div>
                                <small>Valor atual</small>
                                <strong>
                                    {brl(
                                        Number(
                                            item.currentAmount ??
                                            item.initialAmount ??
                                            0
                                        )
                                    )}
                                </strong>
                            </div>

                            <div>
                                <small>Aporte mensal</small>
                                <strong>
                                    {brl(
                                        Number(item.monthlyContribution || 0)
                                    )}
                                </strong>
                            </div>

                            <div>
                                <small>Rentabilidade anual</small>
                                <strong>
                                    {Number(item.annualRatePct || 0)}%
                                </strong>
                            </div>

                            <div>
                                <small>Percentual do CDI</small>
                                <strong>
                                    {Number(item.cdiPct ?? 100)}%
                                </strong>
                            </div>
                        </div>

                        <div className="modal-actions">
                            <button
                                type="button"
                                className="secondary"
                                onClick={() => startEdit(item)}
                            >
                                Editar
                            </button>

                            <button
                                type="button"
                                className="secondary"
                                onClick={() => remove(item)}
                            >
                                Excluir
                            </button>
                        </div>
                    </section>
                ))}
            </div>

            {items.length === 0 && (
                <p>Nenhum investimento cadastrado.</p>
            )}

            <p className="muted">
                CDI anual de referência nas configurações:{" "}
                {cdiAnnual.toFixed(2)}%.
            </p>

            {open && (
                <div className="modal-backdrop">
                    <div className="modal">
                        <div className="modal-head">
                            <h2>
                                {editingId
                                    ? "Editar investimento"
                                    : "Novo investimento"}
                            </h2>

                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={saving}
                                aria-label="Fechar"
                            >
                                ×
                            </button>
                        </div>

                        <form
                            onSubmit={save}
                            className="form-grid"
                        >
                            <label className="span2">
                                Nome do investimento
                                <input
                                    required
                                    value={form.name ?? ""}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            name: e.target.value,
                                        })
                                    }
                                    placeholder="Ex.: CDB com liquidez diária"
                                />
                            </label>

                            <label>
                                Instituição
                                <input
                                    value={form.institution ?? ""}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            institution: e.target.value,
                                        })
                                    }
                                    placeholder="Ex.: Nubank"
                                />
                            </label>

                            <label>
                                Tipo
                                <select
                                    value={form.type ?? "CDB"}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            type: e.target.value,
                                        })
                                    }
                                >
                                    <option value="CDB">CDB</option>
                                    <option value="Tesouro Direto">
                                        Tesouro Direto
                                    </option>
                                    <option value="LCI">LCI</option>
                                    <option value="LCA">LCA</option>
                                    <option value="Poupança">Poupança</option>
                                    <option value="Fundos">Fundos</option>
                                    <option value="Ações">Ações</option>
                                    <option value="FIIs">FIIs</option>
                                    <option value="Criptomoedas">
                                        Criptomoedas
                                    </option>
                                    <option value="Outros">Outros</option>
                                </select>
                            </label>

                            <label>
                                Valor inicial
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={form.initialAmount ?? 0}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            initialAmount: Number(e.target.value),
                                        })
                                    }
                                />
                            </label>

                            <label>
                                Aporte mensal
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={form.monthlyContribution ?? 0}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            monthlyContribution: Number(
                                                e.target.value
                                            ),
                                        })
                                    }
                                />
                            </label>

                            <label>
                                Rentabilidade anual (%)
                                <input
                                    type="number"
                                    step="0.01"
                                    value={form.annualRatePct ?? 0}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            annualRatePct: Number(e.target.value),
                                        })
                                    }
                                />
                            </label>

                            <label>
                                Percentual do CDI (%)
                                <input
                                    type="number"
                                    step="0.01"
                                    value={form.cdiPct ?? 100}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            cdiPct: Number(e.target.value),
                                        })
                                    }
                                />
                            </label>

                            <label>
                                Prazo em meses
                                <input
                                    type="number"
                                    min="0"
                                    value={form.termMonths ?? 12}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            termMonths: Number(e.target.value),
                                        })
                                    }
                                />
                            </label>

                            <label className="span2">
                                Objetivo
                                <input
                                    value={form.objective ?? ""}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            objective: e.target.value,
                                        })
                                    }
                                    placeholder="Ex.: Reserva de emergência"
                                />
                            </label>

                            {error && (
                                <p className="span2" role="alert">
                                    {error}
                                </p>
                            )}

                            <div className="modal-actions span2">
                                <button
                                    type="button"
                                    className="secondary"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancelar
                                </button>

                                <button
                                    className="primary"
                                    type="submit"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Salvando..."
                                        : "Salvar investimento"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

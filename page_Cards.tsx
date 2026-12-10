import { useMemo, useState, type FormEvent } from "react";

import type {
    Card,
    Transaction,
    RecurringExpense,
    Settings,
} from "./domain_types";

import { brl } from "./lib_format";

import {
    cardCommittedAmount,
    installmentAmount,
    monthlyTransactions,
    projectedCardBudget,
} from "./domain_calculations";

type Props = {
    cards: Card[];
    transactions: Transaction[];
    recurring: RecurringExpense[];
    settings: Settings;
    onAdd: (card: Card) => Promise<void>;
    onUpdate: (id: string, card: Card) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
};

const blank = (): Partial<Card> => ({
    name: "",
    limit: 0,
    closingDay: 1,
    dueDay: 10,
});

export default function Cards({
    cards,
    transactions,
    recurring,
    settings,
    onAdd,
    onUpdate,
    onDelete,
}: Props) {
    const [open, setOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<Partial<Card>>(blank());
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

    const monthlyCardForecast = useMemo(
        () => projectedCardBudget(recurring, settings),
        [recurring, settings]
    );

    function startAdd() {
        setEditingId(null);
        setForm(blank());
        setError("");
        setOpen(true);
    }

    function startEdit(card: Card) {
        setEditingId(card.id || null);
        setForm({ ...card });
        setError("");
        setOpen(true);
    }

    function closeModal() {
        if (saving) return;

        setOpen(false);
        setEditingId(null);
        setForm(blank());
        setError("");
    }

    async function save(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");

        const name = form.name?.trim() || "";
        const limit = Number(form.limit);
        const closingDay = Number(form.closingDay);
        const dueDay = Number(form.dueDay);

        if (!name) {
            setError("Informe o nome do cartão.");
            return;
        }

        if (!Number.isFinite(limit) || limit < 0) {
            setError("Informe um limite válido.");
            return;
        }

        if (
            !Number.isInteger(closingDay) ||
            closingDay < 1 ||
            closingDay > 31
        ) {
            setError("O dia de fechamento deve estar entre 1 e 31.");
            return;
        }

        if (
            !Number.isInteger(dueDay) ||
            dueDay < 1 ||
            dueDay > 31
        ) {
            setError("O dia de vencimento deve estar entre 1 e 31.");
            return;
        }

        const value: Card = {
            id: editingId || undefined,
            name,
            limit,
            closingDay,
            dueDay,
        };

        setSaving(true);

        try {
            if (editingId) {
                await onUpdate(editingId, value);
            } else {
                await onAdd(value);
            }

            setOpen(false);
            setEditingId(null);
            setForm(blank());
            setError("");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Não foi possível salvar o cartão."
            );
        } finally {
            setSaving(false);
        }
    }

    async function remove(card: Card) {
        if (!card.id) return;

        const confirmed = window.confirm(
            `Deseja excluir o cartão "${card.name}"?`
        );

        if (!confirmed) return;

        setError("");

        try {
            await onDelete(card.id);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Não foi possível excluir o cartão."
            );
        }
    }

    return (
        <div>
            <header className="page-head">
                <div>
                    <h1>Cartões</h1>
                    <p>Limite, fatura e parcelas sob controle.</p>
                </div>

                <button
                    type="button"
                    className="primary"
                    onClick={startAdd}
                >
                    + Adicionar cartão
                </button>
            </header>

            {error && !open && (
                <p role="alert" className="error-message">
                    {error}
                </p>
            )}

            <section className="panel">
                <h2>Previsão mensal do cartão</h2>

                <div className="dashboard-summary">
                    <div>
                        <span>Orçamento previsto</span>
                        <strong>{brl(monthlyCardForecast)}</strong>
                    </div>

                    <div>
                        <span>Despesas recorrentes no crédito</span>
                        <strong>
                            {brl(
                                Math.max(
                                    0,
                                    monthlyCardForecast -
                                    Number(settings.variableBudget || 0)
                                )
                            )}
                        </strong>
                    </div>

                    <div>
                        <span>Orçamento variável</span>
                        <strong>
                            {brl(Number(settings.variableBudget || 0))}
                        </strong>
                    </div>
                </div>

                <p>
                    <small>
                        Esta é uma previsão de planejamento: soma as despesas
                        recorrentes ativas pagas no cartão de crédito e o
                        orçamento variável mensal. Não representa o limite
                        concedido pelo banco nem o valor já faturado.
                    </small>
                </p>
            </section>

            <div className="card-grid">
                {cards.map((card) => {
                    const committed = card.id
                        ? cardCommittedAmount(transactions, card.id)
                        : 0;

                    const available = Math.max(
                        0,
                        Number(card.limit || 0) - committed
                    );

                    const currentBill = currentMonthTransactions
                        .filter(
                            (transaction) =>
                                transaction.type === "Saída" &&
                                transaction.cardId === card.id
                        )
                        .reduce(
                            (total, transaction) =>
                                total + installmentAmount(transaction),
                            0
                        );

                    const usagePercentage =
                        card.limit > 0
                            ? Math.min(100, (committed / card.limit) * 100)
                            : 0;

                    return (
                        <section
                            className="credit-card"
                            key={card.id || card.name}
                        >
                            <div className="credit-top">
                                <span>{card.name}</span>
                                <span>••••</span>
                            </div>

                            <div>
                                <small>Limite disponível</small>
                                <strong>{brl(available)}</strong>
                            </div>

                            <div className="credit-foot">
                                <span>
                                    Fatura do mês: {brl(currentBill)}
                                </span>

                                <span>
                                    Vence dia {card.dueDay}
                                </span>
                            </div>

                            <div className="dashboard-summary">
                                <div>
                                    <span>Limite total</span>
                                    <strong>{brl(card.limit)}</strong>
                                </div>

                                <div>
                                    <span>Total comprometido</span>
                                    <strong>{brl(committed)}</strong>
                                </div>

                                <div>
                                    <span>Fechamento</span>
                                    <strong>Dia {card.closingDay}</strong>
                                </div>
                            </div>

                            <div
                                className="progress"
                                aria-label={`Limite comprometido: ${usagePercentage.toFixed(0)}%`}
                            >
                                <i
                                    style={{
                                        width: `${usagePercentage}%`,
                                    }}
                                />
                            </div>

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="secondary"
                                    onClick={() => startEdit(card)}
                                >
                                    Editar
                                </button>

                                <button
                                    type="button"
                                    className="secondary"
                                    onClick={() => remove(card)}
                                >
                                    Excluir
                                </button>
                            </div>
                        </section>
                    );
                })}
            </div>

            {cards.length === 0 && (
                <p>Nenhum cartão cadastrado.</p>
            )}

            {open && (
                <div className="modal-backdrop">
                    <div className="modal">
                        <div className="modal-head">
                            <h2>
                                {editingId ? "Editar cartão" : "Novo cartão"}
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

                        <form onSubmit={save} className="form-grid">
                            <label>
                                Nome
                                <input
                                    required
                                    value={form.name ?? ""}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            name: e.target.value,
                                        })
                                    }
                                />
                            </label>

                            <label>
                                Limite
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    required
                                    value={form.limit ?? 0}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            limit: Number(e.target.value),
                                        })
                                    }
                                />
                            </label>

                            <label>
                                Dia do fechamento
                                <input
                                    type="number"
                                    min="1"
                                    max="31"
                                    step="1"
                                    required
                                    value={form.closingDay ?? 1}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            closingDay: Number(e.target.value),
                                        })
                                    }
                                />
                            </label>

                            <label>
                                Dia do vencimento
                                <input
                                    type="number"
                                    min="1"
                                    max="31"
                                    step="1"
                                    required
                                    value={form.dueDay ?? 10}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            dueDay: Number(e.target.value),
                                        })
                                    }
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
                                    type="submit"
                                    className="primary"
                                    disabled={saving}
                                >
                                    {saving ? "Salvando..." : "Salvar cartão"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

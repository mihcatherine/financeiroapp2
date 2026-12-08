import { useState, type FormEvent } from "react";
import type {
  Card,
  Transaction,
  TransactionType,
} from "./domain_types";
import { brl } from "./lib_format";

type Props = {
  transactions: Transaction[];
  cards: Card[];
  onAdd: (transaction: Transaction) => Promise<void>;
  onUpdate: (id: string, transaction: Transaction) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

function emptyForm(): Partial<Transaction> {
  return {
    description: "",
    amount: 0,
    type: "Saída",
    category: "",
    date: new Date().toISOString().slice(0, 10),
    paymentMethod: "Pix",
    cardId: undefined,
    currentInstallment: 1,
    totalInstallments: 1,
    notes: "",
  };
}

export default function Transactions({
  transactions,
  cards,
  onAdd,
  onUpdate,
  onDelete,
}: Props) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Transaction>>(emptyForm());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setOpen(true);
  }

  function startEdit(transaction: Transaction) {
    setEditingId(transaction.id || null);
    setForm({ ...transaction });
    setError("");
    setOpen(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.description?.trim()) {
      setError("Informe a descrição do lançamento.");
      return;
    }

    if (Number(form.amount) <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }

    if (!form.date) {
      setError("Informe a data do lançamento.");
      return;
    }

    if (
      form.paymentMethod === "Cartão de crédito" &&
      !form.cardId
    ) {
      setError("Selecione o cartão utilizado.");
      return;
    }

    const transaction: Transaction = {
      id: editingId || undefined,
      description: form.description.trim(),
      amount: Number(form.amount),
      type: (form.type || "Saída") as TransactionType,
      category: form.category || "",
      date: form.date,
      paymentMethod: form.paymentMethod || "Pix",
      cardId: form.cardId,
      currentInstallment: Number(form.currentInstallment || 1),
      totalInstallments: Number(form.totalInstallments || 1),
      firstInstallmentDate:
        form.firstInstallmentDate || form.date,
      notes: form.notes || "",
    };

    setSaving(true);

    try {
      if (editingId) {
        await onUpdate(editingId, transaction);
      } else {
        await onAdd(transaction);
      }

      setOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar o lançamento."
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(transaction: Transaction) {
    if (!transaction.id) return;

    const confirmed = window.confirm(
      `Deseja excluir o lançamento "${transaction.description}"?`
    );

    if (!confirmed) return;

    setError("");

    try {
      await onDelete(transaction.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir o lançamento."
      );
    }
  }

  const orderedTransactions = [...transactions].sort(
    (a, b) =>
      new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Lançamentos</h1>
          <p>
            Gerencie suas entradas, saídas e movimentações.
          </p>
        </div>

        <button className="primary" onClick={startAdd}>
          + Novo lançamento
        </button>
      </header>

      {error && !open && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Descrição</th>
              <th>Categoria</th>
              <th>Data</th>
              <th>Tipo</th>
              <th>Valor</th>
              <th>Ações</th>
            </tr>
          </thead>

          <tbody>
            {orderedTransactions.map((transaction) => (
              <tr key={transaction.id}>
                <td>{transaction.description}</td>
                <td>{transaction.category || "—"}</td>
                <td>
                  {transaction.date
                    ? new Date(
                        `${transaction.date.slice(0, 10)}T12:00:00`
                      ).toLocaleDateString("pt-BR")
                    : "—"}
                </td>
                <td>{transaction.type}</td>
                <td>{brl(Number(transaction.amount || 0))}</td>
                <td>
                  <div className="modal-actions">
                    <button
                      className="secondary"
                      onClick={() => startEdit(transaction)}
                    >
                      Editar
                    </button>

                    <button
                      className="secondary"
                      onClick={() => remove(transaction)}
                    >
                      Excluir
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {transactions.length === 0 && (
        <p>Nenhum lançamento cadastrado.</p>
      )}

      {open && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>
                {editingId
                  ? "Editar lançamento"
                  : "Novo lançamento"}
              </h2>

              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={save} className="form-grid">
              <label className="span2">
                Descrição
                <input
                  required
                  value={form.description ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      description: e.target.value,
                    })
                  }
                  placeholder="Ex.: Compra no mercado"
                />
              </label>

              <label>
                Valor
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.amount ?? 0}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      amount: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Data
                <input
                  type="date"
                  required
                  value={form.date ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      date: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Tipo de lançamento
                <select
                  value={form.type ?? "Saída"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      type: e.target.value as TransactionType,
                    })
                  }
                >
                  <option value="Entrada">Entrada</option>
                  <option value="Saída">Saída</option>
                  <option value="Investimento">Investimento</option>
                  <option value="Transferência">Transferência</option>
                  <option value="Pagamento de cartão">
                    Pagamento de cartão
                  </option>
                </select>
              </label>

              <label>
                Categoria
                <input
                  value={form.category ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value,
                    })
                  }
                  placeholder="Ex.: Alimentação"
                />
              </label>

              <label>
                Forma de pagamento
                <select
                  value={form.paymentMethod ?? "Pix"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      paymentMethod: e.target.value as Transaction["paymentMethod"],
                      cardId:
                        e.target.value === "Cartão de crédito"
                          ? form.cardId
                          : undefined,
                    })
                  }
                >
                  <option value="Cartão de crédito">
                    Cartão de crédito
                  </option>
                  <option value="Débito">Débito</option>
                  <option value="Pix">Pix</option>
                  <option value="Boleto">Boleto</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Transferência">
                    Transferência
                  </option>
                </select>
              </label>

              {form.paymentMethod === "Cartão de crédito" && (
                <label>
                  Cartão utilizado
                  <select
                    required
                    value={form.cardId ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        cardId: e.target.value || undefined,
                      })
                    }
                  >
                    <option value="">Selecione um cartão</option>

                    {cards.map((card) => (
                      <option
                        key={card.id}
                        value={card.id}
                      >
                        {card.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label>
                Número de parcelas
                <input
                  type="number"
                  min="1"
                  value={form.totalInstallments ?? 1}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      totalInstallments: Number(e.target.value),
                    })
                  }
                />
              </label>

              {form.type === "Saída" &&
                form.paymentMethod === "Cartão de crédito" && (
                  <label>
                    Data da primeira parcela
                    <input
                      type="date"
                      value={
                        form.firstInstallmentDate ||
                        form.date ||
                        ""
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          firstInstallmentDate: e.target.value,
                        })
                      }
                    />
                  </label>
                )}

              <label className="span2">
                Observações
                <textarea
                  value={form.notes ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      notes: e.target.value,
                    })
                  }
                  placeholder="Observações opcionais"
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
                  onClick={() => setOpen(false)}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button
                  className="primary"
                  disabled={saving}
                >
                  {saving ? "Salvando..." : "Salvar lançamento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

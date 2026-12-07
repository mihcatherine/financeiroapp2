import { useState, type FormEvent } from "react";
import type { RecurringExpense } from "./domain_types";
import { brl } from "./lib_format";

type Props = {
  items: RecurringExpense[];
  onAdd: (item: RecurringExpense) => Promise<void>;
  onUpdate: (id: string, item: RecurringExpense) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

function emptyForm(): Partial<RecurringExpense> {
  return {
    name: "",
    amount: 0,
    category: "",
    type: "Fixa",
    frequency: "Mensal",
    dueDay: 1,
    account: "",
    nextDate: new Date().toISOString().slice(0, 10),
    active: true,
    notes: "",
  };
}

export default function Recurring({
  items,
  onAdd,
  onUpdate,
  onDelete,
}: Props) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<RecurringExpense>>(
    emptyForm()
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setOpen(true);
  }

  function startEdit(item: RecurringExpense) {
    setEditingId(item.id || null);
    setForm({ ...item });
    setError("");
    setOpen(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.name?.trim()) {
      setError("Informe o nome da despesa.");
      return;
    }

    if (Number(form.amount) <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }

    if (!form.account?.trim()) {
      setError("Informe a conta vinculada.");
      return;
    }

    if (!form.nextDate) {
      setError("Informe o próximo vencimento.");
      return;
    }

    const item: RecurringExpense = {
      id: editingId || undefined,
      name: form.name.trim(),
      amount: Number(form.amount),
      category: form.category || "",
      type: form.type || "Fixa",
      frequency: form.frequency || "Mensal",
      dueDay: Number(form.dueDay || 1),
      account: form.account.trim(),
      nextDate: form.nextDate,
      active: Boolean(form.active),
      notes: form.notes || "",
    };

    setSaving(true);

    try {
      if (editingId) {
        await onUpdate(editingId, item);
      } else {
        await onAdd(item);
      }

      setOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a despesa."
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: RecurringExpense) {
    if (!item.id) return;

    const confirmed = window.confirm(
      `Deseja excluir "${item.name}"?`
    );

    if (!confirmed) return;

    setError("");

    try {
      await onDelete(item.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir a despesa."
      );
    }
  }

  const activeItems = items.filter((item) => item.active !== false);

  const total = activeItems.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>despesas recorrentes</h1>
          <p>organize suas contas e vencimentos.</p>
        </div>

        <button className="primary" onClick={startAdd}>
          + nova despesa
        </button>
      </header>

      {error && !open && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      <div className="stats-grid">
        <section className="stat-card">
          <span>despesas ativas</span>
          <strong>{activeItems.length}</strong>
        </section>

        <section className="stat-card">
          <span>total recorrente</span>
          <strong>{brl(total)}</strong>
        </section>
      </div>

      <div className="card-grid">
        {items.map((item) => (
          <section className="content-card" key={item.id}>
            <div className="card-head">
              <div>
                <h3>{item.name}</h3>
                <small>
                  {item.category || "Sem categoria"}
                </small>
              </div>

              <span>
                {item.active ? "Ativa" : "Inativa"}
              </span>
            </div>

            <div className="investment-details">
              <div>
                <small>valor</small>
                <strong>{brl(Number(item.amount || 0))}</strong>
              </div>

              <div>
                <small>frequência</small>
                <strong>{item.frequency}</strong>
              </div>

              <div>
                <small>próximo vencimento</small>
                <strong>
                  {item.nextDate
                    ? new Date(
                        `${item.nextDate.slice(0, 10)}T12:00:00`
                      ).toLocaleDateString("pt-BR")
                    : "Não informado"}
                </strong>
              </div>

              <div>
                <small>conta</small>
                <strong>{item.account}</strong>
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="secondary"
                onClick={() => startEdit(item)}
              >
                editar
              </button>

              <button
                className="secondary"
                onClick={() => remove(item)}
              >
                excluir
              </button>
            </div>
          </section>
        ))}
      </div>

      {items.length === 0 && (
        <p>Nenhuma despesa recorrente cadastrada.</p>
      )}

      {open && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>
                {editingId
                  ? "editar despesa"
                  : "nova despesa recorrente"}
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
                nome da despesa
                <input
                  required
                  value={form.name ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                    })
                  }
                  placeholder="Ex.: Internet, aluguel, academia"
                />
              </label>

              <label>
                valor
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
                categoria
                <input
                  value={form.category ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value,
                    })
                  }
                  placeholder="Ex.: Moradia"
                />
              </label>

              <label>
                tipo
                <select
                  value={form.type ?? "Fixa"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      type: e.target.value as RecurringExpense["type"],
                    })
                  }
                >
                  <option value="Fixa">Fixa</option>
                  <option value="Variável">Variável</option>
                  <option value="Parcelada">Parcelada</option>
                  <option value="Recorrente">Recorrente</option>
                </select>
              </label>

              <label>
                frequência
                <select
                  value={form.frequency ?? "Mensal"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      frequency: e.target.value as RecurringExpense["frequency"],
                    })
                  }
                >
                  <option value="Mensal">Mensal</option>
                  <option value="Semanal">Semanal</option>
                  <option value="Anual">Anual</option>
                </select>
              </label>

              <label>
                conta vinculada
                <input
                  required
                  value={form.account ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      account: e.target.value,
                    })
                  }
                  placeholder="Ex.: Nubank"
                />
              </label>

              <label>
                próximo vencimento
                <input
                  type="date"
                  required
                  value={form.nextDate ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      nextDate: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                dia do vencimento
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={form.dueDay ?? 1}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      dueDay: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label className="span2">
                observações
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

              <label className="span2">
                <input
                  type="checkbox"
                  checked={form.active !== false}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      active: e.target.checked,
                    })
                  }
                />
                despesa ativa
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
                  cancelar
                </button>

                <button
                  className="primary"
                  disabled={saving}
                >
                  {saving ? "salvando..." : "salvar despesa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

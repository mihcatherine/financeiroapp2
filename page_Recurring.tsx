import { useState } from "react";
import type { FormEvent } from "react";
import type { RecurringExpense } from "./domain_types";
import { brl } from "./lib_format";

type Props = {
  items: RecurringExpense[];
  onAdd: (item: RecurringExpense) => Promise<void>;
};

export default function Recurring({ items, onAdd }: Props) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState<Partial<RecurringExpense>>({
    name: "",
    amount: 0,
    category: "Contas",
    account: "",
    frequency: "Mensal",
    nextDate: "",
    active: true,
    type: "Fixa",
  });

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!form.name?.trim()) {
      setError("Informe o nome da despesa.");
      return;
    }

    if (!form.amount || form.amount <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }

    if (!form.account?.trim()) {
      setError("Informe a conta vinculada.");
      return;
    }

    if (!form.nextDate) {
      setError("Informe a data do próximo vencimento.");
      return;
    }

    setSaving(true);

    try {
      await onAdd({
        name: form.name.trim(),
        amount: Number(form.amount),
        category: form.category?.trim() || "Contas",
        account: form.account.trim(),
        frequency: form.frequency || "Mensal",
        nextDate: new Date(
          `${form.nextDate.slice(0, 10)}T12:00:00`
        ).toISOString(),
        type: "Fixa",
        active: true,
      });

      setForm({
        name: "",
        amount: 0,
        category: "Contas",
        account: "",
        frequency: "Mensal",
        nextDate: "",
        active: true,
        type: "Fixa",
      });

      setOpen(false);
    } catch (err) {
      console.error("Erro ao salvar despesa:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a despesa."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>despesas fixas</h1>
          <p>
            compromissos recorrentes considerados no planejamento.
          </p>
        </div>

        <button
          className="primary"
          onClick={() => {
            setError("");
            setOpen(true);
          }}
        >
          + nova despesa
        </button>
      </header>

      <section className="panel table-panel">
        <table>
          <thead>
            <tr>
              <th>despesa</th>
              <th>valor</th>
              <th>categoria</th>
              <th>conta</th>
              <th>frequência</th>
              <th>vencimento</th>
            </tr>
          </thead>

          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{brl(item.amount)}</td>
                <td>{item.category}</td>
                <td>{item.account}</td>
                <td>{item.frequency}</td>
                <td>
                  {item.nextDate
                    ? new Date(item.nextDate).toLocaleDateString("pt-BR")
                    : "—"}
                </td>
              </tr>
            ))}

            {items.length === 0 && (
              <tr>
                <td colSpan={6}>
                  nenhuma despesa cadastrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {open && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>nova despesa</h2>

              <button
                type="button"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="form-grid"
            >
              <label>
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
                />
              </label>

              <label>
                valor
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount ?? ""}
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
                />
              </label>

              <label>
                conta vinculada
                <input
                  required
                  value={form.account ?? ""}
                  placeholder="Ex.: Nubank"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      account: e.target.value,
                    })
                  }
                />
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
                próximo vencimento
                <input
                  required
                  type="date"
                  value={form.nextDate?.slice(0, 10) ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      nextDate: e.target.value,
                    })
                  }
                />
              </label>

              {error && (
                <div className="span2" role="alert">
                  <p style={{ color: "#c0392b" }}>
                    {error}
                  </p>
                </div>
              )}

              <div className="modal-actions span2">
                <button
                  type="button"
                  className="secondary"
                  disabled={saving}
                  onClick={() => setOpen(false)}
                >
                  cancelar
                </button>

                <button
                  type="submit"
                  className="primary"
                  disabled={saving}
                >
                  {saving ? "salvando..." : "salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

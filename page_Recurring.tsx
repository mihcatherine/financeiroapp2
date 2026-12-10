import { useState } from "react";
import type { FormEvent } from "react";
import type { PaymentMethod, RecurringExpense } from "./domain_types";
import { brl } from "./lib_format";

type Props = {
  items: RecurringExpense[];
  onAdd: (item: RecurringExpense) => Promise<void>;
  onUpdate: (id: string, item: RecurringExpense) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

const paymentMethods: PaymentMethod[] = [
  "Cartão de crédito",
  "Débito",
  "Pix",
  "Boleto",
  "Dinheiro",
  "Transferência",
];

const emptyForm: Partial<RecurringExpense> = {
  name: "",
  amount: 0,
  category: "Contas",
  type: "Fixa",
  frequency: "Mensal",
  paymentMethod: "Pix",
  nextDate: "",
  active: true,
};

export default function Recurring({
  items,
  onAdd,
  onUpdate,
  onDelete,
}: Props) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<RecurringExpense>>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function openNewForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setOpen(true);
  }

  function openEditForm(item: RecurringExpense) {
    setEditingId(item.id || null);
    setForm({ ...item });
    setError("");
    setOpen(true);
  }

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

    if (!form.paymentMethod) {
      setError("Selecione a forma de pagamento.");
      return;
    }

    if (!form.nextDate) {
      setError("Informe a data do próximo vencimento.");
      return;
    }

    setSaving(true);

    try {
      const payload: RecurringExpense = {
        ...form,
        id: editingId || undefined,
        name: form.name.trim(),
        amount: Number(form.amount),
        category: form.category?.trim() || "Contas",
        type: form.type || "Fixa",
        frequency: form.frequency || "Mensal",
        paymentMethod: form.paymentMethod,
        nextDate: form.nextDate,
        active: form.active ?? true,
      };

      if (editingId) {
        await onUpdate(editingId, payload);
      } else {
        await onAdd(payload);
      }

      setOpen(false);
      setEditingId(null);
      setForm({ ...emptyForm });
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

  async function handleDelete(item: RecurringExpense) {
    if (!item.id) return;

    if (!window.confirm(`Deseja excluir a despesa "${item.name}"?`)) {
      return;
    }

    try {
      await onDelete(item.id);
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir a despesa."
      );
    }
  }

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Despesas fixas</h1>
          <p>Gerencie seus compromissos e pagamentos recorrentes.</p>
        </div>

        <button className="primary" onClick={openNewForm}>
          + Nova despesa
        </button>
      </header>

      <section className="panel table-panel">
        <table>
          <thead>
            <tr>
              <th>Despesa</th>
              <th>Valor</th>
              <th>Categoria</th>
              <th>Forma de pagamento</th>
              <th>Frequência</th>
              <th>Vencimento</th>
              <th>Ações</th>
            </tr>
          </thead>

          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{brl(item.amount)}</td>
                <td>{item.category}</td>
                <td>{item.paymentMethod || "Não informada"}</td>
                <td>{item.frequency}</td>
                <td>
                  {item.nextDate
                    ? new Date(`${item.nextDate.slice(0, 10)}T12:00:00`)
                        .toLocaleDateString("pt-BR")
                    : "—"}
                </td>
                <td>
                  <div className="modal-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => openEditForm(item)}
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      className="secondary"
                      onClick={() => handleDelete(item)}
                    >
                      Excluir
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {items.length === 0 && (
              <tr>
                <td colSpan={7}>Nenhuma despesa cadastrada.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {open && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>{editingId ? "Editar despesa" : "Nova despesa"}</h2>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="form-grid">
              <label>
                Nome da despesa
                <input
                  required
                  value={form.name ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </label>

              <label>
                Valor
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
                Categoria
                <input
                  value={form.category ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                />
              </label>

              <label>
                Forma de pagamento
                <select
                  required
                  value={form.paymentMethod ?? "Pix"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      paymentMethod: e.target.value as PaymentMethod,
                    })
                  }
                >
                  {paymentMethods.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Tipo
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
                Frequência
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
                Próximo vencimento
                <input
                  required
                  type="date"
                  value={form.nextDate?.slice(0, 10) ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, nextDate: e.target.value })
                  }
                />
              </label>

              <label>
                Situação
                <select
                  value={form.active === false ? "false" : "true"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      active: e.target.value === "true",
                    })
                  }
                >
                  <option value="true">Ativa</option>
                  <option value="false">Inativa</option>
                </select>
              </label>

              {error && (
                <p className="span2" role="alert" style={{ color: "#c0392b" }}>
                  {error}
                </p>
              )}

              <div className="modal-actions span2">
                <button
                  type="button"
                  className="secondary"
                  disabled={saving}
                  onClick={() => setOpen(false)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="primary"
                  disabled={saving}
                >
                  {saving ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

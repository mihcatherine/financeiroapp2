import { useState, type FormEvent } from "react";

import type {
  PaymentMethod,
  RecurringExpense,
} from "./domain_types";

import { brl } from "./lib_format";

type RecurringForm = {
  name: string;
  amount: string;
  category: string;
  type: RecurringExpense["type"];
  frequency: RecurringExpense["frequency"];
  paymentMethod: string;
  dueDay: string;
  nextDate: string;
  active: boolean;
  notes: string;
};

type Props = {
  items: RecurringExpense[];
  onAdd: (item: RecurringExpense) => Promise<void>;
  onUpdate: (
    id: string,
    item: RecurringExpense,
  ) => Promise<void>;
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

const emptyForm: RecurringForm = {
  name: "",
  amount: "",
  category: "",
  type: "Fixa",
  frequency: "Mensal",
  paymentMethod: "Pix",
  dueDay: "",
  nextDate: new Date().toISOString().slice(0, 10),
  active: true,
  notes: "",
};

export default function Recurring({
  items,
  onAdd,
  onUpdate,
  onDelete,
}: Props) {
  const [form, setForm] =
    useState<RecurringForm>(emptyForm);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const orderedItems = [...items].sort((a, b) => {
    if (a.active !== b.active) {
      return a.active ? -1 : 1;
    }

    return a.name.localeCompare(b.name);
  });

  const updateField = <K extends keyof RecurringForm>(
    field: K,
    value: RecurringForm[K],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  function startNew() {
    setEditingId(null);

    setForm({
      ...emptyForm,
      nextDate: new Date().toISOString().slice(0, 10),
    });

    setShowForm(true);
  }

  function startEdit(item: RecurringExpense) {
    setEditingId(item.id || null);

    setForm({
      name: item.name || "",
      amount: String(item.amount ?? ""),
      category: item.category || "",
      type: item.type || "Fixa",
      frequency: item.frequency || "Mensal",
      paymentMethod: String(
        item.paymentMethod ?? "Pix",
      ),
      dueDay: item.dueDay
        ? String(item.dueDay)
        : "",
      nextDate:
        item.nextDate ||
        new Date().toISOString().slice(0, 10),
      active: item.active ?? true,
      notes: item.notes || "",
    });

    setShowForm(true);
  }

  function cancelForm() {
    setForm({
      ...emptyForm,
      nextDate: new Date().toISOString().slice(0, 10),
    });

    setEditingId(null);
    setShowForm(false);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const normalizedAmount = form.amount
      .trim()
      .replace(/\./g, "")
      .replace(",", ".");

    const amount = Number(normalizedAmount);

    if (!form.name.trim()) {
      alert("Informe o nome da despesa.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Informe um valor válido.");
      return;
    }

    if (!form.category.trim()) {
      alert("Informe a categoria da despesa.");
      return;
    }

    if (!form.paymentMethod.trim()) {
      alert("Selecione a forma de pagamento.");
      return;
    }

    if (!form.nextDate) {
      alert("Informe a próxima data de cobrança.");
      return;
    }

    const dueDay = form.dueDay
      ? Number(form.dueDay)
      : undefined;

    if (
      dueDay !== undefined &&
      (!Number.isInteger(dueDay) ||
        dueDay < 1 ||
        dueDay > 31)
    ) {
      alert("Informe um dia de vencimento entre 1 e 31.");
      return;
    }

    const itemData: RecurringExpense = {
      name: form.name.trim(),
      amount,
      category: form.category.trim(),
      type: form.type,
      frequency: form.frequency,
      paymentMethod: form.paymentMethod.trim(),
      dueDay,
      nextDate: form.nextDate,
      active: form.active,
      notes: form.notes.trim() || undefined,
    };

    setSaving(true);

    try {
      if (editingId) {
        await onUpdate(editingId, {
          ...itemData,
          id: editingId,
        });
      } else {
        await onAdd(itemData);
      }

      cancelForm();
    } catch (error) {
      console.error(
        "Erro ao salvar despesa recorrente:",
        error,
      );

      alert(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a despesa.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(
    item: RecurringExpense,
  ) {
    if (!item.id) return;

    const confirmed = window.confirm(
      `Deseja excluir a despesa recorrente "${item.name}"?`,
    );

    if (!confirmed) return;

    try {
      await onDelete(item.id);

      if (editingId === item.id) {
        cancelForm();
      }
    } catch (error) {
      console.error(
        "Erro ao excluir despesa recorrente:",
        error,
      );

      alert(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir a despesa.",
      );
    }
  }

  const monthlyAmount = (
    item: RecurringExpense,
  ): number => {
    const amount = Number(item.amount || 0);

    if (item.frequency === "Semanal") {
      return (amount * 52) / 12;
    }

    if (item.frequency === "Anual") {
      return amount / 12;
    }

    return amount;
  };

  const monthlyTotal = items
    .filter((item) => item.active)
    .reduce(
      (total, item) => total + monthlyAmount(item),
      0,
    );

  const monthlyCardTotal = items
    .filter(
      (item) =>
        item.active &&
        item.paymentMethod === "Cartão de crédito",
    )
    .reduce(
      (total, item) => total + monthlyAmount(item),
      0,
    );

  return (
    <div className="page-container recurring-page">
      <header className="page-header">
        <div>
          <span className="dashboard-eyebrow">
            PLANEJAMENTO FINANCEIRO
          </span>

          <h1>Despesas recorrentes</h1>

          <p>
            Organize suas contas fixas, cobranças
            frequentes e despesas parceladas.
          </p>
        </div>

        <button ton" onClick={startNew}>
          + Nova despesa
        </button>
      </header>

      <section className="kpi-grid">
        <div className="panel">
          <span>Total mensal previsto</span>
          <strong>{brl(monthlyTotal)}</strong>
        </div>

        <div className="panel">
          <span>Recorrentes no cartão</span>
          <strong>{brl(monthlyCardTotal)}</strong>
        </div>

        <div className="panel">
          <span>Despesas cadastradas</span>
          <strong>{items.length}</strong>
        </div>
      </section>

      {showForm && (
        <section className="panel recurring-form-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>
                {editingId
                  ? "Editar despesa"
                  : "Nova despesa"}
              </h2>

              <p>
                Preencha os dados da cobrança recorrente.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="recurring-form"
          >
            <div className="form-grid">
              <label>
                <span>Nome da despesa</span>

                <input
                  value={form.name}
                  onChange={(event) =>
                    updateField(
                      "name",
                      event.target.value,
                    )
                  }
                  placeholder="Ex.: academia, internet, streaming"
                  required
                />
              </label>

              <label>
                <span>Valor</span>

                <input
                  inputMode="decimal"
                  value={form.amount}
                  onChange={(event) =>
                    updateField(
                      "amount",
                      event.target.value,
                    )
                  }
                  placeholder="0,00"
                  required
                />
              </label>

              <label>
                <span>Categoria</span>

                <input
                  value={form.category}
                  onChange={(event) =>
                    updateField(
                      "category",
                      event.target.value,
                    )
                  }
                  placeholder="Ex.: moradia, saúde, lazer"
                  required
                />
              </label>

              <label>
                <span>Tipo de despesa</span>

                <select
                  value={form.type}
                  onChange={(event) =>
                    updateField(
                      "type",
                      event.target
                        .value as RecurringExpense["type"],
                    )
                  }
                >
                  <option value="Fixa">Fixa</option>
                  <option value="Variável">
                    Variável
                  </option>
                  <option value="Parcelada">
                    Parcelada
                  </option>
                  <option value="Recorrente">
                    Recorrente
                  </option>
                </select>
              </label>

              <label>
                <span>Frequência</span>

                <select
                  value={form.frequency}
                  onChange={(event) =>
                    updateField(
                      "frequency",
                      event.target
                        .value as RecurringExpense["frequency"],
                    )
                  }
                >
                  <option value="Mensal">Mensal</option>
                  <option value="Semanal">Semanal</option>
                  <option value="Anual">Anual</option>
                </select>
              </label>

              <label>
                <span>Forma de pagamento</span>

                <select
                  value={form.paymentMethod}
                  onChange={(event) =>
                    updateField(
                      "paymentMethod",
                      event.target.value,
                    )
                  }
                  required
                >
                  {!paymentMethods.includes(
                    form.paymentMethod as PaymentMethod,
                  ) &&
                    form.paymentMethod && (
                      <option value={form.paymentMethod}>
                        Revisar forma antiga:{" "}
                        {form.paymentMethod}
                      </option>
                    )}

                  {paymentMethods.map((method) => (
                    <option
                      key={method}
                      value={method}
                    >
                      {method}
                    </option>
                  ))}
                </select>

                <small>
                  Despesas pagas no cartão entram na
                  previsão da fatura.
                </small>
              </label>

              <label>
                <span>Dia do vencimento</span>

                <input
                  type="number"
                  min="1"
                  max="31"
                  value={form.dueDay}
                  onChange={(event) =>
                    updateField(
                      "dueDay",
                      event.target.value,
                    )
                  }
                  placeholder="Ex.: 10"
                />
              </label>

              <label>
                <span>Próxima data de cobrança</span>

                <input
                  type="date"
                  value={form.nextDate}
                  onChange={(event) =>
                    updateField(
                      "nextDate",
                      event.target.value,
                    )
                  }
                  required
                />
              </label>
            </div>

            <label className="recurring-notes">
              <span>Observações</span>

              <textarea
                value={form.notes}
                onChange={(event) =>
                  updateField(
                    "notes",
                    event.target.value,
                  )
                }
                placeholder="Informações adicionais (opcional)"
                rows={3}
              />
            </label>

            <label className="recurring-active">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) =>
                  updateField(
                    "active",
                    event.target.checked,
                  )
                }
              />

              <span>Despesa ativa</span>
            </label>

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={cancelForm}
                disabled={saving}
              >
                Cancelar
              </button>

              <button type="submit" disabled={saving}>
                {saving
                  ? "Salvando..."
                  : editingId
                    ? "Salvar alterações"
                    : "Salvar despesa"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="panel recurring-list-panel">
        <div className="dashboard-panel-heading">
          <div>
            <h2>Despesas cadastradas</h2>
            <p>Consulte e gerencie suas cobranças.</p>
          </div>
        </div>

        {orderedItems.length === 0 ? (
          <div className="dashboard-empty">
            <span>
              Nenhuma despesa recorrente cadastrada.
            </span>

            <p>
              Adicione uma despesa para começar seu
              planejamento.
            </p>
          </div>
        ) : (
          <div className="recurring-list">
            {orderedItems.map((item) => (
              <article
                className="recurring-item"
                key={item.id || item.name}
              >
                <div className="recurring-item-main">
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.category}</span>
                  </div>

                  <strong>{brl(item.amount)}</strong>
                </div>

                <div className="recurring-item-details">
                  <span>{item.type}</span>
                  <span>{item.frequency}</span>

                  <span>
                    Pagamento:{" "}
                    {item.paymentMethod ||
                      "Não informado"}
                  </span>

                  {item.dueDay && (
                    <span>
                      Vencimento: dia {item.dueDay}
                    </span>
                  )}

                  <span>
                    {item.active ? "Ativa" : "Inativa"}
                  </span>
                </div>

                {item.notes && (
                  <p className="recurring-item-notes">
                    {item.notes}
                  </p>
                )}

                <div className="recurring-item-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => startEdit(item)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    className="danger-button"
                    onClick={() => handleDelete(item)}
                  >
                    Excluir
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

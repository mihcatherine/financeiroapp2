import { useState } from "react";
import type { Goal } from "./domain_types";
import { brl, pct } from "./lib_format";

type GoalsProps = {
  goals: Goal[];
  onAdd: (goal: Goal) => Promise<void>;
  onUpdate: (id: string, goal: Goal) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

const emptyForm = (): Partial<Goal> => ({
  name: "",
  targetAmount: 0,
  currentAmount: 0,
  deadline: "",
  objective: "",
});

export default function Goals({
  goals,
  onAdd,
  onUpdate,
  onDelete,
}: GoalsProps) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Goal>>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setOpen(true);
  }

  function startEdit(goal: Goal) {
    if (!goal.id) {
      setError("Não foi possível identificar esta meta.");
      return;
    }

    setEditingId(goal.id);
    setForm({
      ...goal,
      deadline: goal.deadline
        ? String(goal.deadline).slice(0, 10)
        : "",
    });
    setError("");
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.name?.trim()) {
      setError("Informe o nome da meta.");
      return;
    }

    if (Number(form.targetAmount) <= 0) {
      setError("Informe um valor desejado maior que zero.");
      return;
    }

    const payload: Goal = {
      id: editingId || undefined,
      name: form.name.trim(),
      targetAmount: Number(form.targetAmount || 0),
      currentAmount: Number(form.currentAmount || 0),
      deadline: form.deadline || undefined,
      monthlyContribution: 0,
      objective: form.objective || "",
    };

    try {
      setSaving(true);

      if (editingId) {
        await onUpdate(editingId, payload);
      } else {
        await onAdd(payload);
      }

      setOpen(false);
      setForm(emptyForm());
      setEditingId(null);
    } catch (err) {
      console.error("Erro ao salvar meta:", err);
      setError("Não foi possível salvar. Seus dados foram preservados. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(goal: Goal) {
    if (!goal.id) {
      setError("Não foi possível identificar esta meta.");
      return;
    }

    const confirmed = window.confirm(
      `Deseja realmente excluir a meta "${goal.name}"?`
    );

    if (!confirmed) return;

    setError("");

    try {
      await onDelete(goal.id);
    } catch (err) {
      console.error("Erro ao excluir meta:", err);
      setError("Não foi possível excluir a meta. Tente novamente.");
    }
  }

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Metas</h1>
          <p>Transforme planos em objetivos acompanháveis.</p>
        </div>

        <button className="primary" onClick={startAdd}>
          + Nova meta
        </button>
      </header>

      {error && <p role="alert" className="error-message">{error}</p>}

      <div className="goal-grid">
        {goals.map((goal) => {
          const progress = goal.targetAmount
            ? Math.min(
                1,
                goal.currentAmount / goal.targetAmount
              )
            : 0;

          return (
            <section className="panel" key={goal.id}>
              <div className="goal-title">
                <h2>{goal.name}</h2>
                <b>{pct(progress)}</b>
              </div>

              <div className="progress">
                <i style={{ width: `${progress * 100}%` }} />
              </div>

              <div className="goal-values">
                <span>
                  {brl(goal.currentAmount)} acumulados
                </span>
                <span>
                  {brl(
                    Math.max(
                      0,
                      goal.targetAmount - goal.currentAmount
                    )
                  )} restantes
                </span>
              </div>

              {goal.deadline && (
                <small>
                  Prazo: {new Date(
                    goal.deadline
                  ).toLocaleDateString("pt-BR", {
                    timeZone: "UTC",
                  })}
                </small>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => startEdit(goal)}
                >
                  Editar
                </button>

                <button
                  type="button"
                  className="secondary"
                  onClick={() => remove(goal)}
                >
                  Excluir
                </button>
              </div>
            </section>
          );
        })}

        {goals.length === 0 && (
          <p>Nenhuma meta cadastrada.</p>
        )}
      </div>

      {open && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>{editingId ? "Editar meta" : "Nova meta"}</h2>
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
                Nome
                <input
                  required
                  maxLength={100}
                  value={form.name ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </label>

              <label>
                Valor desejado
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.targetAmount ?? 0}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      targetAmount: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Valor acumulado
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.currentAmount ?? 0}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      currentAmount: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Prazo
                <input
                  type="date"
                  value={form.deadline ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      deadline: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Categoria
                <input
                  maxLength={100}
                  value={form.objective ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      objective: e.target.value,
                    })
                  }
                />
              </label>

              {error && (
                <p className="span2" role="alert">{error}</p>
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

import { useState } from "react";
import type { Goal } from "./domain_types";
import { brl, pct } from "./lib_format";

type Props = {
  goals: Goal[];
  onAdd: (g: Goal) => Promise<void>;
  onUpdate: (id: string, g: Goal) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

export default function Goals({
  goals,
  onAdd,
  onUpdate,
  onDelete,
}: Props) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState<Partial<Goal>>({
    targetAmount: 0,
    currentAmount: 0,
    monthlyContribution: 0,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const payload: Goal = {
        id: editingId || undefined,
        name: f.name || "Meta",
        targetAmount: Number(f.targetAmount || 0),
        currentAmount: Number(f.currentAmount || 0),
        monthlyContribution: Number(f.monthlyContribution || 0),
        deadline: f.deadline,
        objective: f.objective,
        notes: f.notes,
      };

      if (editingId) {
        await onUpdate(editingId, payload);
      } else {
        await onAdd(payload);
      }

      setOpen(false);
      setEditingId(null);
      setF({
        targetAmount: 0,
        currentAmount: 0,
        monthlyContribution: 0,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a meta."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Metas</h1>
          <p>Transforme planos em objetivos acompanháveis.</p>
        </div>

        <button
          className="primary"
          onClick={() => {
            setEditingId(null);
            setF({
              targetAmount: 0,
              currentAmount: 0,
              monthlyContribution: 0,
            });
            setError("");
            setOpen(true);
          }}
        >
          + Nova meta
        </button>
      </header>

      <div className="goal-grid">
        {goals.map((g) => {
          const progress = g.targetAmount
            ? Math.min(1, g.currentAmount / g.targetAmount)
            : 0;

          return (
            <section className="panel" key={g.id}>
              <div className="goal-title">
                <h2>{g.name}</h2>
                <b>{pct(progress)}</b>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setEditingId(g.id || null);
                    setF({ ...g });
                    setError("");
                    setOpen(true);
                  }}
                >
                  Editar
                </button>

                <button
                  type="button"
                  className="secondary"
                  onClick={async () => {
                    if (
                      g.id &&
                      window.confirm("Excluir esta meta?")
                    ) {
                      try {
                        await onDelete(g.id);
                      } catch (err) {
                        alert(
                          err instanceof Error
                            ? err.message
                            : "Não foi possível excluir."
                        );
                      }
                    }
                  }}
                >
                  Excluir
                </button>
              </div>

              <div className="progress">
                <i style={{ width: `${progress * 100}%` }} />
              </div>

              <div className="goal-values">
                <span>{brl(g.currentAmount)} acumulados</span>
                <span>
                  {brl(Math.max(0, g.targetAmount - g.currentAmount))} restantes
                </span>
              </div>

              <small>
                Aporte mensal: {brl(g.monthlyContribution)}
              </small>
            </section>
          );
        })}
      </div>

      {open && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>{editingId ? "Editar meta" : "Nova meta"}</h2>
              <button type="button" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="form-grid">
              <label className="span2">
                Nome
                <input
                  required
                  value={f.name ?? ""}
                  onChange={(e) =>
                    setF({ ...f, name: e.target.value })
                  }
                />
              </label>

              <label>
                Valor necessário
                <input
                  type="number"
                  step="0.01"
                  value={f.targetAmount ?? ""}
                  onChange={(e) =>
                    setF({
                      ...f,
                      targetAmount: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Valor acumulado
                <input
                  type="number"
                  step="0.01"
                  value={f.currentAmount ?? ""}
                  onChange={(e) =>
                    setF({
                      ...f,
                      currentAmount: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Aporte mensal
                <input
                  type="number"
                  step="0.01"
                  value={f.monthlyContribution ?? ""}
                  onChange={(e) =>
                    setF({
                      ...f,
                      monthlyContribution: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Prazo
                <input
                  type="date"
                  value={f.deadline ?? ""}
                  onChange={(e) =>
                    setF({ ...f, deadline: e.target.value })
                  }
                />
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
                  onClick={() => setOpen(false)}
                >
                  Cancelar
                </button>

                <button className="primary" disabled={saving}>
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

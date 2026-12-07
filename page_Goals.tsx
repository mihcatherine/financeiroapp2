import { useState } from "react";
import type { Goal } from "./domain_types";
import { brl, pct } from "./lib_format";

export default function Goals({
  goals,
  onAdd,
}: {
  goals: Goal[];
  onAdd: (g: Goal) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<Partial<Goal>>({
    targetAmount: 0,
    currentAmount: 0,
    monthlyContribution: 0,
  });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();

    await onAdd({
      name: f.name || "Meta",
      targetAmount: +(f.targetAmount || 0),
      currentAmount: +(f.currentAmount || 0),
      monthlyContribution: +(f.monthlyContribution || 0),
      deadline: f.deadline,
      objective: f.objective,
      notes: f.notes,
    });

    setOpen(false);
  };

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>metas</h1>
          <p>transforme planos em objetivos acompanháveis.</p>
        </div>

        <button className="primary" onClick={() => setOpen(true)}>
          + nova meta
        </button>
      </header>

      <div className="goal-grid">
        {goals.map((g) => {
          const p = g.targetAmount
            ? Math.min(1, g.currentAmount / g.targetAmount)
            : 0;

          return (
            <section className="panel" key={g.id}>
              <div className="goal-title">
                <h2>{g.name}</h2>
                <b>{pct(p)}</b>
              </div>

              <div className="progress">
                <i style={{ width: `${p * 100}%` }} />
              </div>

              <div className="goal-values">
                <span>{brl(g.currentAmount)} acumulados</span>
                <span>
                  {brl(Math.max(0, g.targetAmount - g.currentAmount))} restantes
                </span>
              </div>

              <small>
                aporte mensal: {brl(g.monthlyContribution)}
              </small>
            </section>
          );
        })}
      </div>

      {open && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>nova meta</h2>
              <button onClick={() => setOpen(false)}>×</button>
            </div>

            <form onSubmit={add} className="form-grid">
              <label className="span2">
                nome
                <input
                  required
                  value={f.name ?? ""}
                  onChange={(e) =>
                    setF({ ...f, name: e.target.value })
                  }
                />
              </label>

              <label>
                valor necessário
                <input
                  type="number"
                  step="0.01"
                  value={f.targetAmount ?? ""}
                  onChange={(e) =>
                    setF({
                      ...f,
                      targetAmount: +e.target.value,
                    })
                  }
                />
              </label>

              <label>
                valor acumulado
                <input
                  type="number"
                  step="0.01"
                  value={f.currentAmount ?? ""}
                  onChange={(e) =>
                    setF({
                      ...f,
                      currentAmount: +e.target.value,
                    })
                  }
                />
              </label>

              <label>
                aporte mensal
                <input
                  type="number"
                  step="0.01"
                  value={f.monthlyContribution ?? ""}
                  onChange={(e) =>
                    setF({
                      ...f,
                      monthlyContribution: +e.target.value,
                    })
                  }
                />
              </label>

              <label>
                prazo
                <input
                  type="date"
                  value={f.deadline ?? ""}
                  onChange={(e) =>
                    setF({
                      ...f,
                      deadline: e.target.value,
                    })
                  }
                />
              </label>

              <div className="modal-actions span2">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setOpen(false)}
                >
                  cancelar
                </button>

                <button className="primary">salvar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

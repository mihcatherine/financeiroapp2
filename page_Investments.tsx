import { useState, type FormEvent } from "react";
import type { Investment, Settings } from "./domain_types";
import { brl } from "./lib_format";

type Props = {
  items: Investment[];
  settings: Settings;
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

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.name?.trim()) {
      setError("Informe o nome do investimento.");
      return;
    }

    if (Number(form.initialAmount) < 0 ||
        Number(form.monthlyContribution) < 0) {
      setError("Os valores não podem ser negativos.");
      return;
    }

    const investment: Investment = {
      id: editingId || undefined,
      name: form.name.trim(),
      institution: form.institution || "",
      type: form.type || "CDB",
      initialAmount: Number(form.initialAmount || 0),
      monthlyContribution: Number(form.monthlyContribution || 0),
      annualRatePct: Number(form.annualRatePct || 0),
      cdiPct: Number(form.cdiPct || 0),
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
    (total, item) => total + Number(item.initialAmount || 0),
    0
  );

  const totalMonthly = items.reduce(
    (total, item) => total + Number(item.monthlyContribution || 0),
    0
  );

  const cdiAnnual = Number(settings.cdiAnnualPct || 0) * 100;

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>investimentos</h1>
          <p>acompanhe seus investimentos e projeções.</p>
        </div>

        <button className="primary" onClick={startAdd}>
          + novo investimento
        </button>
      </header>

      {error && !open && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      <div className="stats-grid">
        <section className="stat-card">
          <span>total investido</span>
          <strong>{brl(totalInvested)}</strong>
        </section>

        <section className="stat-card">
          <span>aportes mensais</span>
          <strong>{brl(totalMonthly)}</strong>
        </section>

        <section className="stat-card">
          <span>investimentos cadastrados</span>
          <strong>{items.length}</strong>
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
                <small>valor inicial</small>
                <strong>
                  {brl(Number(item.initialAmount || 0))}
                </strong>
              </div>

              <div>
                <small>aporte mensal</small>
                <strong>
                  {brl(Number(item.monthlyContribution || 0))}
                </strong>
              </div>

              <div>
                <small>rentabilidade anual</small>
                <strong>
                  {Number(item.annualRatePct || 0)}%
                </strong>
              </div>

              <div>
                <small>percentual do CDI</small>
                <strong>
                  {Number(item.cdiPct || 0)}%
                </strong>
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
        <p>Nenhum investimento cadastrado.</p>
      )}

      <p className="muted">
        CDI anual de referência nas configurações: {cdiAnnual.toFixed(2)}%.
      </p>

      {open && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>
                {editingId
                  ? "editar investimento"
                  : "novo investimento"}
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
                nome do investimento
                <input
                  required
                  value={form.name ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                    })
                  }
                  placeholder="Ex.: CDB liquidez diária"
                />
              </label>

              <label>
                instituição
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
                tipo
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
                valor inicial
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
                aporte mensal
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.monthlyContribution ?? 0}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      monthlyContribution: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                rentabilidade anual (%)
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
                percentual do CDI (%)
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
                prazo em meses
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
                objetivo
                <input
                  value={form.objective ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      objective: e.target.value,
                    })
                  }
                  placeholder="Ex.: reserva de emergência"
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
                  cancelar
                </button>

                <button
                  className="primary"
                  disabled={saving}
                >
                  {saving ? "salvando..." : "salvar investimento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

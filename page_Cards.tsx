import { useState, type FormEvent } from "react";
import type { Card } from "./domain_types";
import { brl } from "./lib_format";

type Props = {
  cards: Card[];
  transactions: any[];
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
  onAdd,
  onUpdate,
  onDelete,
}: Props) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Card>>(blank());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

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

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.name?.trim() || Number(form.limit) < 0) {
      setError("Confira o nome e o limite do cartão.");
      return;
    }

    const value: Card = {
      id: editingId || undefined,
      name: form.name.trim(),
      limit: Number(form.limit || 0),
      closingDay: Number(form.closingDay || 1),
      dueDay: Number(form.dueDay || 1),
    };

    setSaving(true);

    try {
      if (editingId) {
        await onUpdate(editingId, value);
      } else {
        await onAdd(value);
      }

      setOpen(false);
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
    if (
      !card.id ||
      !window.confirm(`Deseja excluir o cartão "${card.name}"?`)
    ) {
      return;
    }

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

        <button className="primary" onClick={startAdd}>
          + Adicionar cartão
        </button>
      </header>

      {error && !open && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      <div className="card-grid">
        {cards.map((c) => {
          const used = transactions
            .filter(
              (t) => t.cardId === c.id && t.type === "Saída"
            )
            .reduce(
              (a, t) =>
                a + t.amount / (t.totalInstallments || 1),
              0
            );

          return (
            <section className="credit-card" key={c.id}>
              <div className="credit-top">
                <span>{c.name}</span>
                <span>••••</span>
              </div>

              <div>
                <small>Limite disponível</small>
                <strong>{brl(Math.max(0, c.limit - used))}</strong>
              </div>

              <div className="credit-foot">
                <span>Fatura: {brl(used)}</span>
                <span>Vence dia {c.dueDay}</span>
              </div>

              <div className="modal-actions">
                <button
                  className="secondary"
                  onClick={() => startEdit(c)}
                >
                  Editar
                </button>

                <button
                  className="secondary"
                  onClick={() => remove(c)}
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
                onClick={() => setOpen(false)}
                disabled={saving}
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
                  onClick={() => setOpen(false)}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button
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

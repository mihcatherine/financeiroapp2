import { useMemo, useState, type FormEvent } from "react";

import type {
  Card,
  Transaction,
  TransactionType,
} from "./domain_types";

import { brl, monthName } from "./lib_format";

type Props = {
  transactions: Transaction[];
  cards: Card[];
  onAdd: (transaction: Transaction) => Promise<void>;
  onUpdate: (id: string, transaction: Transaction) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

function localDate(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function emptyForm(): Partial<Transaction> {
  return {
    description: "",
    amount: 0,
    type: "Saída",
    category: "",
    date: localDate(),
    paymentMethod: "Pix",
    cardId: undefined,
    currentInstallment: 1,
    totalInstallments: 1,
    notes: "",
  };
}

/**
 * Calcula o mês da primeira fatura.
 *
 * Compra após o fechamento: próxima fatura.
 * Compra até o fechamento: fatura do mês da compra.
 */
function getFirstInvoiceDate(
  purchaseDate: string,
  card?: Card
): string {
  if (!purchaseDate) return "";

  const date = new Date(`${purchaseDate}T12:00:00`);

  if (Number.isNaN(date.getTime())) return purchaseDate;

  const closingDay = Number(card?.closingDay || 1);

  if (date.getDate() > closingDay) {
    date.setMonth(date.getMonth() + 1);
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}-01`;
}

function addMonths(dateString: string, amount: number): Date {
  const date = new Date(`${dateString.slice(0, 10)}T12:00:00`);

  return new Date(
    date.getFullYear(),
    date.getMonth() + amount,
    1
  );
}

function formatInvoiceMonth(date: Date): string {
  const month = monthName(date.getMonth() + 1);
  const year = date.getFullYear();

  return `${month.charAt(0).toUpperCase()}${month.slice(1)}/${year}`;
}

function isCardPurchase(transaction: Partial<Transaction>): boolean {
  return (
    transaction.type === "Saída" &&
    transaction.paymentMethod === "Cartão de crédito"
  );
}

function isCardPayment(transaction: Partial<Transaction>): boolean {
  return transaction.type === "Pagamento de cartão";
}

function requiresCard(transaction: Partial<Transaction>): boolean {
  return isCardPurchase(transaction) || isCardPayment(transaction);
}

type DisplayRow = {
  transaction: Transaction;
  installmentNumber: number;
  installmentTotal: number;
  amount: number;
  invoiceDate: Date | null;
  key: string;
};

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

  const selectedCard = cards.find(
    (card) => card.id === form.cardId
  );

  const firstInvoiceDate = isCardPurchase(form)
    ? getFirstInvoiceDate(form.date || "", selectedCard)
    : form.date || "";

  const installmentCount = Math.max(
    1,
    Math.floor(Number(form.totalInstallments || 1))
  );

  const previewInstallmentAmount =
    Number(form.amount || 0) / installmentCount;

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

  function closeModal() {
    if (saving) return;

    setOpen(false);
    setEditingId(null);
    setForm(emptyForm());
    setError("");
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!form.description?.trim()) {
      setError("Informe a descrição do lançamento.");
      return;
    }

    if (
      !Number.isFinite(Number(form.amount)) ||
      Number(form.amount) <= 0
    ) {
      setError("Informe um valor maior que zero.");
      return;
    }

    if (!form.date) {
      setError("Informe a data do lançamento.");
      return;
    }

    if (requiresCard(form) && !form.cardId) {
      setError("Selecione o cartão correspondente.");
      return;
    }

    if (
      isCardPurchase(form) &&
      (
        !Number.isInteger(Number(form.totalInstallments)) ||
        Number(form.totalInstallments) < 1 ||
        Number(form.totalInstallments) > 120
      )
    ) {
      setError("Informe uma quantidade de parcelas entre 1 e 120.");
      return;
    }

    const total = isCardPurchase(form)
      ? Number(form.totalInstallments || 1)
      : 1;

    const automaticFirstDate = isCardPurchase(form)
      ? getFirstInvoiceDate(form.date, selectedCard)
      : form.date;

    const transaction: Transaction = {
      id: editingId || undefined,
      description: form.description.trim(),
      amount: Number(form.amount),
      type: (form.type || "Saída") as TransactionType,
      category: form.category || "",
      date: form.date,
      paymentMethod: form.paymentMethod || "Pix",

      // Compras no crédito e pagamentos de fatura
      // precisam manter o vínculo com o cartão.
      cardId: requiresCard(form) ? form.cardId : undefined,

      currentInstallment: 1,
      totalInstallments: total,
      firstInstallmentDate: automaticFirstDate,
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
      setEditingId(null);
      setForm(emptyForm());
      setError("");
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
      `Deseja excluir "${transaction.description}" e todas as parcelas programadas?`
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

  /**
   * Cria linhas visuais para cada parcela.
   * A compra original continua sendo um único registro no banco.
   */
  const displayRows = useMemo(() => {
    const rows: DisplayRow[] = [];

    transactions.forEach((transaction) => {
      const total = Math.max(
        1,
        Number(transaction.totalInstallments || 1)
      );

      const cardPurchase =
        transaction.type === "Saída" &&
        transaction.paymentMethod === "Cartão de crédito";

      if (cardPurchase && total > 1) {
        const firstDate =
          transaction.firstInstallmentDate || transaction.date;

        const firstInvoice = new Date(
          `${firstDate.slice(0, 10)}T12:00:00`
        );

        if (Number.isNaN(firstInvoice.getTime())) return;

        for (let index = 0; index < total; index++) {
          const invoiceDate = addMonths(firstDate, index);

          rows.push({
            transaction,
            installmentNumber: index + 1,
            installmentTotal: total,
            amount: Number(transaction.amount || 0) / total,
            invoiceDate,
            key: `${transaction.id}-${index + 1}`,
          });
        }
      } else {
        let invoiceDate: Date | null = null;

        if (cardPurchase) {
          const date =
            transaction.firstInstallmentDate || transaction.date;

          invoiceDate = new Date(
            `${date.slice(0, 10)}T12:00:00`
          );

          if (Number.isNaN(invoiceDate.getTime())) {
            invoiceDate = null;
          }
        }

        rows.push({
          transaction,
          installmentNumber: 1,
          installmentTotal: 1,
          amount: Number(transaction.amount || 0),
          invoiceDate,
          key: transaction.id || transaction.description,
        });
      }
    });

    return rows.sort((a, b) => {
      const dateA =
        a.invoiceDate ||
        new Date(`${a.transaction.date}T12:00:00`);

      const dateB =
        b.invoiceDate ||
        new Date(`${b.transaction.date}T12:00:00`);

      return dateB.getTime() - dateA.getTime();
    });
  }, [transactions]);

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Lançamentos</h1>
          <p>
            Gerencie suas entradas, saídas e movimentações.
          </p>
        </div>

        <button
          type="button"
          className="primary"
          onClick={startAdd}
        >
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
              <th>Fatura / data</th>
              <th>Tipo</th>
              <th>Valor</th>
              <th>Ações</th>
            </tr>
          </thead>

          <tbody>
            {displayRows.map((row) => {
              const transaction = row.transaction;

              const cardPurchase = isCardPurchase(transaction);
              const cardPayment = isCardPayment(transaction);

              const linkedCard = cards.find(
                (card) => card.id === transaction.cardId
              );

              return (
                <tr key={row.key}>
                  <td>
                    {transaction.description}

                    {cardPurchase && row.installmentTotal > 1 && (
                      <div>
                        <small>
                          Parcela {row.installmentNumber}/
                          {row.installmentTotal}
                        </small>
                      </div>
                    )}

                    {cardPurchase && (
                      <div>
                        <small>
                          Cartão de crédito
                          {linkedCard ? ` · ${linkedCard.name}` : ""}
                        </small>
                      </div>
                    )}

                    {cardPayment && (
                      <div>
                        <small>
                          Fatura paga
                          {linkedCard ? ` · ${linkedCard.name}` : ""}
                        </small>
                      </div>
                    )}
                  </td>

                  <td>{transaction.category || "—"}</td>

                  <td>
                    {cardPurchase && row.invoiceDate
                      ? formatInvoiceMonth(row.invoiceDate)
                      : transaction.date
                        ? new Date(
                            `${transaction.date.slice(0, 10)}T12:00:00`
                          ).toLocaleDateString("pt-BR")
                        : "—"}
                  </td>

                  <td>{transaction.type}</td>

                  <td>{brl(row.amount)}</td>

                  <td>
                    <div className="modal-actions">
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => startEdit(transaction)}
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        className="secondary"
                        onClick={() => remove(transaction)}
                      >
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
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
                onClick={closeModal}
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
                Valor total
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
                Data do lançamento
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
                  onChange={(e) => {
                    const nextType = e.target.value as TransactionType;

                    const keepCard =
                      nextType === "Pagamento de cartão" ||
                      (
                        nextType === "Saída" &&
                        form.paymentMethod === "Cartão de crédito"
                      );

                    setForm({
                      ...form,
                      type: nextType,
                      totalInstallments: 1,
                      cardId: keepCard ? form.cardId : undefined,
                    });
                  }}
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
                  onChange={(e) => {
                    const nextMethod =
                      e.target.value as Transaction["paymentMethod"];

                    setForm({
                      ...form,
                      paymentMethod: nextMethod,
                      cardId:
                        nextMethod === "Cartão de crédito" ||
                        isCardPayment(form)
                          ? form.cardId
                          : undefined,
                      totalInstallments:
                        nextMethod === "Cartão de crédito" &&
                        form.type === "Saída"
                          ? form.totalInstallments || 1
                          : 1,
                    });
                  }}
                >
                  <option value="Cartão de crédito">
                    Cartão de crédito
                  </option>
                  <option value="Débito">Débito</option>
                  <option value="Pix">Pix</option>
                  <option value="Boleto">Boleto</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Transferência">Transferência</option>
                </select>
              </label>

              {requiresCard(form) && (
                <label>
                  {isCardPayment(form)
                    ? "Cartão cuja fatura foi paga"
                    : "Cartão utilizado"}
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

              {isCardPurchase(form) && (
                <>
                  <label>
                    Número de parcelas
                    <input
                      type="number"
                      min="1"
                      max="120"
                      step="1"
                      value={form.totalInstallments ?? 1}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          totalInstallments: Number(e.target.value),
                        })
                      }
                    />
                  </label>

                  <div className="summary-box span2">
                    <div>
                      <span>Valor de cada parcela</span>
                      <b>{brl(previewInstallmentAmount)}</b>
                    </div>

                    <div>
                      <span>Primeira fatura</span>
                      <b>
                        {firstInvoiceDate
                          ? formatInvoiceMonth(
                              new Date(`${firstInvoiceDate}T12:00:00`)
                            )
                          : "Selecione a data"}
                      </b>
                    </div>

                    <div>
                      <span>Última fatura</span>
                      <b>
                        {firstInvoiceDate
                          ? formatInvoiceMonth(
                              addMonths(
                                firstInvoiceDate,
                                installmentCount - 1
                              )
                            )
                          : "—"}
                      </b>
                    </div>
                  </div>

                  <p className="span2">
                    <small>
                      As parcelas serão distribuídas automaticamente
                      conforme o dia de fechamento do cartão.
                      A compra será salva uma única vez e as parcelas
                      aparecerão nos respectivos meses.
                    </small>
                  </p>
                </>
              )}

              {isCardPayment(form) && (
                <p className="span2">
                  <small>
                    Este lançamento registra o pagamento da fatura
                    do cartão selecionado. Ele não cria uma nova
                    compra nem gera parcelas.
                  </small>
                </p>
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
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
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

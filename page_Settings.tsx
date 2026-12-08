import { useState } from "react";
import type { Settings as S } from "./domain_types";
import {
  estimateNetSalary,
  firstPayment,
  secondPayment,
  brl,
} from "./lib_format";

export default function Settings({
  settings,
  onSave,
}: {
  settings: S;
  onSave: (s: S) => Promise<void>;
}) {
  const [f, setF] = useState(settings);

  const save = async (e: any) => {
    e.preventDefault();
    await onSave({ ...f });
    alert("Configurações salvas!");
  };

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Configurações</h1>
          <p>
            Altere os parâmetros sem precisar refazer seus cálculos.
          </p>
        </div>
      </header>

      <section className="panel">
        <form className="form-grid" onSubmit={save}>
          <label>
            Salário bruto
            <input
              type="number"
              step="0.01"
              value={f.salaryGross}
              onChange={(e) =>
                setF({
                  ...f,
                  salaryGross: +e.target.value,
                })
              }
            />
          </label>

          <label>
            INSS (%)
            <input
              type="number"
              step="0.001"
              value={f.inssPct * 100}
              onChange={(e) =>
                setF({
                  ...f,
                  inssPct: +e.target.value / 100,
                })
              }
            />
          </label>

          <label>
            Outros descontos
            <input
              type="number"
              step="0.01"
              value={f.payrollOtherDiscounts}
              onChange={(e) =>
                setF({
                  ...f,
                  payrollOtherDiscounts: +e.target.value,
                })
              }
            />
          </label>

          <label>
            1º pagamento (%)
            <input
              type="number"
              step="0.01"
              value={f.firstPaymentPct * 100}
              onChange={(e) =>
                setF({
                  ...f,
                  firstPaymentPct: +e.target.value / 100,
                })
              }
            />
          </label>

          <label>
            Dia do 1º pagamento
            <input
              type="number"
              value={f.firstPaymentDay}
              onChange={(e) =>
                setF({
                  ...f,
                  firstPaymentDay: +e.target.value,
                })
              }
            />
          </label>

          <label>
            Dias úteis para 2º pagamento
            <input
              type="number"
              value={f.secondPaymentBusinessDays}
              onChange={(e) =>
                setF({
                  ...f,
                  secondPaymentBusinessDays: +e.target.value,
                })
              }
            />
          </label>

          <label>
            Outras entradas mensais
            <input
              type="number"
              step="0.01"
              value={f.otherMonthlyIncome}
              onChange={(e) =>
                setF({
                  ...f,
                  otherMonthlyIncome: +e.target.value,
                })
              }
            />
          </label>

          <label>
            Orçamento variável
            <input
              type="number"
              step="0.01"
              value={f.variableBudget}
              onChange={(e) =>
                setF({
                  ...f,
                  variableBudget: +e.target.value,
                })
              }
            />
          </label>

          <label>
            CDI anual estimado (%)
            <input
              type="number"
              step="0.01"
              value={f.cdiAnnualPct * 100}
              onChange={(e) =>
                setF({
                  ...f,
                  cdiAnnualPct: +e.target.value / 100,
                })
              }
            />
          </label>

          <div className="summary-box span2">
            <div>
              <span>Líquido estimado</span>
              <b>{brl(estimateNetSalary(f))}</b>
            </div>

            <div>
              <span>1º pagamento</span>
              <b>{brl(firstPayment(f))}</b>
            </div>

            <div>
              <span>2º pagamento</span>
              <b>{brl(secondPayment(f))}</b>
            </div>
          </div>

          <div className="modal-actions span2">
            <button className="primary">
              Salvar configurações
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

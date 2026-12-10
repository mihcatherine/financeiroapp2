import { useEffect, useState } from "react";

import type { Settings as S } from "./domain_types";

import {
    estimateNetSalary,
    day20Advance,
    day5SalaryBalance,
    brl,
} from "./lib_format";

export default function Settings({
    settings,
    onSave,
}: {
    settings: S;
    onSave: (s: S) => Promise<void>;
}) {
    const [f, setF] = useState<S>({
        ...settings,
        variableBudget: settings.variableBudget ?? 500,
    });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setF({
            ...settings,
            variableBudget: settings.variableBudget ?? 500,
        });
    }, [settings]);

    function updateField<K extends keyof S>(
        field: K,
        value: S[K]
    ) {
        setF((current) => ({
            ...current,
            [field]: value,
        }));
    }

    const save = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (saving) return;

        if (
            f.salaryGross < 0 ||
            f.payrollOtherDiscounts < 0 ||
            f.otherMonthlyIncome < 0 ||
            f.variableBudget < 0
        ) {
            alert("Os valores não podem ser negativos.");
            return;
        }

        if (f.inssPct < 0 || f.inssPct > 1) {
            alert("Informe um percentual de INSS válido.");
            return;
        }

        if (f.firstPaymentPct < 0 || f.firstPaymentPct > 1) {
            alert("O percentual do adiantamento deve estar entre 0 e 100%.");
            return;
        }

        if (f.firstPaymentDay < 1 || f.firstPaymentDay > 31) {
            alert("Informe um dia válido para o adiantamento.");
            return;
        }

        if (
            f.secondPaymentBusinessDays < 1 ||
            f.secondPaymentBusinessDays > 31
        ) {
            alert("Informe uma quantidade válida de dias úteis.");
            return;
        }

        try {
            setSaving(true);
            await onSave({ ...f });
            alert("Configurações salvas!");
        } catch (error) {
            console.error("Erro ao salvar configurações:", error);
            alert("Não foi possível salvar as configurações. Tente novamente.");
        } finally {
            setSaving(false);
        }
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
                    <div className="span2">
                        <p>
                            <strong>Planejamento financeiro</strong>
                        </p>
                        <p>
                            Os valores informados nesta página são utilizados
                            para projeções e estimativas. Eles não são
                            adicionados automaticamente ao seu saldo ou aos
                            seus lançamentos. Para registrar dinheiro
                            efetivamente recebido, utilize a página
                            Lançamentos.
                        </p>
                    </div>

                    <label>
                        Salário bruto
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={f.salaryGross}
                            onChange={(e) =>
                                updateField("salaryGross", Number(e.target.value))
                            }
                        />
                    </label>

                    <label>
                        INSS (%)
                        <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.0001"
                            value={Number((f.inssPct * 100).toFixed(4))}
                            onChange={(e) =>
                                updateField("inssPct", Number(e.target.value) / 100)
                            }
                        />
                    </label>

                    <label>
                        Outros descontos
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={f.payrollOtherDiscounts}
                            onChange={(e) =>
                                updateField(
                                    "payrollOtherDiscounts",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </label>

                    <label>
                        Percentual do adiantamento do dia 20 (%)
                        <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={Number((f.firstPaymentPct * 100).toFixed(2))}
                            onChange={(e) =>
                                updateField(
                                    "firstPaymentPct",
                                    Number(e.target.value) / 100
                                )
                            }
                        />
                    </label>

                    <label>
                        Dia do adiantamento
                        <input
                            type="number"
                            min="1"
                            max="31"
                            step="1"
                            value={f.firstPaymentDay}
                            onChange={(e) =>
                                updateField("firstPaymentDay", Number(e.target.value))
                            }
                        />
                    </label>

                    <label>
                        Prazo do pagamento do saldo (dias úteis)
                        <input
                            type="number"
                            min="1"
                            max="31"
                            step="1"
                            value={f.secondPaymentBusinessDays}
                            onChange={(e) =>
                                updateField(
                                    "secondPaymentBusinessDays",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </label>

                    <label>
                        Outras entradas mensais previstas
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={f.otherMonthlyIncome}
                            onChange={(e) =>
                                updateField(
                                    "otherMonthlyIncome",
                                    Number(e.target.value)
                                )
                            }
                        />
                    </label>

                    <label>
                        Orçamento variável mensal
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={f.variableBudget}
                            onChange={(e) =>
                                updateField("variableBudget", Number(e.target.value))
                            }
                        />
                    </label>

                    <label>
                        CDI anual estimado (%)
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={Number((f.cdiAnnualPct * 100).toFixed(2))}
                            onChange={(e) =>
                                updateField(
                                    "cdiAnnualPct",
                                    Number(e.target.value) / 100
                                )
                            }
                        />
                    </label>

                    <div className="summary-box span2">
                        <div>
                            <span>Salário líquido previsto</span>
                            <b>{brl(estimateNetSalary(f))}</b>
                        </div>

                        <div>
                            <span>Dia 5 · saldo do salário</span>
                            <b>{brl(day5SalaryBalance(f))}</b>
                        </div>

                        <div>
                            <span>Dia 20 · adiantamento</span>
                            <b>{brl(day20Advance(f))}</b>
                        </div>
                    </div>

                    <div className="span2">
                        <p>
                            <small>
                                O saldo do salário é estimado após os descontos
                                informados e a dedução do adiantamento. O
                                pagamento do dia 5 corresponde ao saldo; o
                                adiantamento do dia 20 será reservado para
                                investimento no planejamento, sem ser lançado
                                automaticamente como investimento realizado.
                            </small>
                        </p>
                    </div>

                    <div className="modal-actions span2">
                        <button
                            className="primary"
                            type="submit"
                            disabled={saving}
                        >
                            {saving ? "Salvando..." : "Salvar configurações"}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

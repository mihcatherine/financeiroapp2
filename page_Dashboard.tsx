import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Kpi from "./component_Kpi";
import { brl, monthName, pct } from "./lib_format";
import {
  metrics,
  monthlyTransactions,
  installmentAmount,
  projectedCardBudget,
} from "./domain_calculations";

import type {
  Card,
  Goal,
  Investment,
  RecurringExpense,
  Settings,
  Transaction,
} from "./domain_types";

type PeriodMode = "month" | "year";

const VARIABLE_CATEGORIES = [
  {
    name: "Lazer e alimentação fora",
    keywords: ["lazer", "restaurante", "alimentacao", "comida", "lanche", "delivery", "ifood", "bar", "passeio"],
  },
  {
    name: "Roupas",
    keywords: ["roupa", "vestuario", "calcado", "sapato", "tenis", "acessorio"],
  },
  {
    name: "Compras online",
    keywords: ["compra online", "compras online", "internet", "loja online", "marketplace", "amazon", "shopee", "shein"],
  },
  {
    name: "Higiene pessoal",
    keywords: ["higiene", "perfumaria", "cosmetico", "beleza", "cabelo", "maquiagem", "skin care"],
  },
  {
    name: "Saúde",
    keywords: ["saude", "farmacia", "medicamento", "consulta", "exame", "medico", "dentista"],
  },
] as const;

function normalizeCategory(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function getVariableCategory(category: string) {
  const normalized = normalizeCategory(category);

  return VARIABLE_CATEGORIES.find((item) =>
    item.keywords.some((keyword) =>
      normalized.includes(normalizeCategory(keyword))
    )
  )?.name;
}

export default function Dashboard({
  transactions,
  cards,
  goals,
  investments,
  settings,
  recurring = [],
}: {
  transactions: Transaction[];
  cards: Card[];
  goals: Goal[];
  investments: Investment[];
  settings: Settings;
  recurring?: RecurringExpense[];
}) {
  const now = new Date();

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [periodMode, setPeriodMode] = useState<PeriodMode>("month");

  const monthsOfYear = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) =>
        metrics(
          transactions,
          cards,
          settings,
          year,
          index + 1,
          recurring
        )
      ),
    [transactions, cards, settings, year, recurring]
  );

  const monthlyMetrics = useMemo(
    () =>
      metrics(
        transactions,
        cards,
        settings,
        year,
        month,
        recurring
      ),
    [transactions, cards, settings, year, month, recurring]
  );

  const m = useMemo(() => {
    if (periodMode === "month") return monthlyMetrics;

    const income = monthsOfYear.reduce((total, item) => total + item.income, 0);
    const projectedIncome = monthsOfYear.reduce(
      (total, item) => total + item.projectedIncome,
      0
    );
    const expenses = monthsOfYear.reduce(
      (total, item) => total + item.expenses,
      0
    );
    const recurringExpenses = monthsOfYear.reduce(
      (total, item) => total + item.recurringExpenses,
      0
    );
    const investments = monthsOfYear.reduce(
      (total, item) => total + item.investments,
      0
    );
    const cardSpend = monthsOfYear.reduce(
      (total, item) => total + item.cardSpend,
      0
    );
    const available = income - expenses - investments;

    return {
      income,
      projectedIncome,
      expenses,
      recurringExpenses,
      investments,
      saved: Math.max(0, available),
      available,
      cardSpend,
      totalLimit: monthlyMetrics.totalLimit,
      usedLimit: monthlyMetrics.usedLimit,
      availableLimit: monthlyMetrics.availableLimit,
    };
  }, [periodMode, monthlyMetrics, monthsOfYear]);

  const selectedTransactions = useMemo(() => {
    if (periodMode === "month") {
      return monthlyTransactions(transactions, year, month);
    }

    return Array.from({ length: 12 }, (_, index) =>
      monthlyTransactions(transactions, year, index + 1)
    ).flat();
  }, [transactions, year, month, periodMode]);

  const categories = useMemo(
    () =>
      Object.entries(
        selectedTransactions
          .filter((transaction) => transaction.type === "Saída")
          .reduce<Record<string, number>>((accumulator, transaction) => {
            accumulator[transaction.category] =
              (accumulator[transaction.category] || 0) +
              installmentAmount(transaction);

            return accumulator;
          }, {})
      )
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value),
    [selectedTransactions]
  );

  const variableSpending = useMemo(() => {
    const totals: Record<string, number> = {};

    VARIABLE_CATEGORIES.forEach((category) => {
      totals[category.name] = 0;
    });

    selectedTransactions
      .filter((transaction) => transaction.type === "Saída")
      .forEach((transaction) => {
        const category = getVariableCategory(transaction.category);

        if (category) {
          totals[category] += installmentAmount(transaction);
        }
      });

    return VARIABLE_CATEGORIES.map((category) => ({
      name: category.name,
      value: totals[category.name],
    }));
  }, [selectedTransactions]);

  const variableBudget =
    Number(settings.variableBudget ?? 500) *
    (periodMode === "year" ? 12 : 1);

  const variableSpent = variableSpending.reduce(
    (total, category) => total + category.value,
    0
  );

  const variableRemaining = variableBudget - variableSpent;

  const cardForecast = useMemo(
    () => projectedCardBudget(recurring, settings),
    [recurring, settings]
  );

  const evolution = useMemo(() => {
    if (periodMode === "year") {
      return monthsOfYear.map((item, index) => ({
        name: monthName(index + 1).slice(0, 3),
        renda: item.income,
        gastos: item.expenses,
        investimentos: item.investments,
      }));
    }

    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(year, month - 1 - index, 1);
      const selectedMonth = date.getMonth() + 1;
      const selectedYear = date.getFullYear();

      const item = metrics(
        transactions,
        cards,
        settings,
        selectedYear,
        selectedMonth,
        recurring
      );

      return {
        name: `${String(selectedMonth).padStart(2, "0")}/${String(
          selectedYear
        ).slice(-2)}`,
        renda: item.income,
        gastos: item.expenses,
        investimentos: item.investments,
      };
    }).reverse();
  }, [
    periodMode,
    monthsOfYear,
    transactions,
    cards,
    settings,
    year,
    month,
    recurring,
  ]);

  const investedPatrimony =
    investments.reduce(
      (total, investment) =>
        total + Number(investment.currentAmount ?? investment.initialAmount ?? 0),
      0
    ) +
    transactions
      .filter((transaction) => transaction.type === "Investimento")
      .reduce(
        (total, transaction) => total + Number(transaction.amount || 0),
        0
      );

  const periodLabel =
    periodMode === "month"
      ? `${monthName(month)} de ${year}`
      : `Ano de ${year}`;

  const incomeLabel =
    periodMode === "month" ? "Renda recebida" : "Renda recebida no ano";

  const expenseLabel =
    periodMode === "month" ? "Gastos no mês" : "Gastos no ano";

  const investmentLabel =
    periodMode === "month" ? "Investido no mês" : "Investido no ano";

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <span className="dashboard-eyebrow">SUA VIDA FINANCEIRA</span>
          <h1>Visão geral</h1>
          <p>Acompanhe seu dinheiro e seus objetivos em um só lugar.</p>
        </div>

        <div className="dashboard-filters">
          <label>
            <span>Visualização</span>
            <select
              value={periodMode}
              onChange={(event) =>
                setPeriodMode(event.target.value as PeriodMode)
              }
            >
              <option value="month">Mensal</option>
              <option value="year">Anual</option>
            </select>
          </label>

          {periodMode === "month" && (
            <label>
              <span>Mês</span>
              <select
                value={month}
                onChange={(event) => setMonth(Number(event.target.value))}
              >
                {Array.from({ length: 12 }, (_, index) => index + 1).map(
                  (value) => (
                    <option key={value} value={value}>
                      {monthName(value)}
                    </option>
                  )
                )}
              </select>
            </label>
          )}

          <label>
            <span>Ano</span>
            <select
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
            >
              {Array.from({ length: 11 }, (_, index) => 2025 + index).map(
                (value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                )
              )}
            </select>
          </label>
        </div>
      </header>

      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">RESUMO DO PERÍODO</span>
          <h2>{periodLabel}</h2>
          <p>Pequenas escolhas constroem grandes conquistas.</p>
        </div>

        <div className="dashboard-welcome-balance">
          <span>Saldo real do período</span>
          <strong>{brl(m.available)}</strong>
          <small>
            Entradas recebidas menos despesas e investimentos lançados
          </small>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">SEU DINHEIRO</span>
            <h2>Indicadores financeiros</h2>
          </div>
        </div>

        <div className="kpi-grid dashboard-kpis">
          <Kpi label="Saldo real" value={brl(m.available)} />
          <Kpi label={incomeLabel} value={brl(m.income)} />
          <Kpi label="Renda prevista" value={brl(m.projectedIncome)} />
          <Kpi label={expenseLabel} value={brl(m.expenses)} />
          <Kpi label={investmentLabel} value={brl(m.investments)} />
          <Kpi label="Limite disponível" value={brl(m.availableLimit)} />
          <Kpi label="Gastos no cartão" value={brl(m.cardSpend)} />
          <Kpi label="Patrimônio investido" value={brl(investedPatrimony)} />
          <Kpi
            label="% da renda poupada"
            value={pct(m.income > 0 ? m.saved / m.income : 0)}
          />
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">ANÁLISE FINANCEIRA</span>
            <h2>Movimentação do dinheiro</h2>
          </div>
          <span className="dashboard-period-tag">{periodLabel}</span>
        </div>

        <div className="chart-grid dashboard-charts">
          <section className="panel dashboard-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>
                  {periodMode === "month"
                    ? "Evolução mensal"
                    : "Evolução do ano"}
                </h2>
                <p>Comparativo de renda recebida, gastos e investimentos</p>
              </div>
              <span className="dashboard-panel-icon">01</span>
            </div>

            <div className="chart dashboard-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={evolution}
                  margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid
                    stroke="#e9e8df"
                    strokeDasharray="3 5"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "#7d8175", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#7d8175", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={55}
                  />
                  <Tooltip
                    formatter={(value: any) => brl(Number(value))}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e8e4d8",
                      background: "#fffdf8",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="renda"
                    name="Renda recebida"
                    stroke="#526c4c"
                    strokeWidth={3}
                    dot={{ r: 3, fill: "#526c4c" }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="gastos"
                    name="Gastos"
                    stroke="#c39a57"
                    strokeWidth={3}
                    dot={{ r: 3, fill: "#c39a57" }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="investimentos"
                    name="Investimentos"
                    stroke="#9aa58a"
                    strokeWidth={3}
                    dot={{ r: 3, fill: "#9aa58a" }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="dashboard-legend">
              <span><i className="legend-income" /> Renda</span>
              <span><i className="legend-expenses" /> Gastos</span>
              <span><i className="legend-investments" /> Investimentos</span>
            </div>
          </section>

          <section className="panel dashboard-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>Gastos por categoria</h2>
                <p>Distribuição das despesas no período</p>
              </div>
              <span className="dashboard-panel-icon">02</span>
            </div>

            <div className="chart dashboard-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categories}
                  margin={{ top: 12, right: 10, left: 0, bottom: 35 }}
                >
                  <CartesianGrid
                    stroke="#e9e8df"
                    strokeDasharray="3 5"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    angle={-25}
                    textAnchor="end"
                    interval={0}
                    height={65}
                    tick={{ fill: "#7d8175", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#7d8175", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={55}
                  />
                  <Tooltip
                    formatter={(value: any) => brl(Number(value))}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e8e4d8",
                      background: "#fffdf8",
                    }}
                  />
                  <Bar
                    dataKey="value"
                    name="Despesas"
                    fill="#8c9878"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">ORÇAMENTO VARIÁVEL</span>
            <h2>Controle dos seus R$ {Number(settings.variableBudget ?? 500).toFixed(2).replace(".", ",")}</h2>
            <p>
              Acompanhamento dos gastos variáveis sem misturar o orçamento
              com o limite bancário do cartão.
            </p>
          </div>
        </div>

        <div className="two-col dashboard-bottom">
          <section className="panel dashboard-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>Gastos por categoria</h2>
                <p>Valores lançados no período selecionado</p>
              </div>
              <span className="dashboard-panel-icon">05</span>
            </div>

            <div className="dashboard-summary">
              {variableSpending.map((category) => (
                <div key={category.name}>
                  <span>{category.name}</span>
                  <strong>{brl(category.value)}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="panel dashboard-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>Saldo do orçamento variável</h2>
                <p>
                  {periodMode === "month"
                    ? "Limite mensal configurado"
                    : "Limite mensal multiplicado por 12"}
                </p>
              </div>
              <span className="dashboard-panel-icon">06</span>
            </div>

            <div className="dashboard-summary">
              <div>
                <span>Orçamento disponível</span>
                <strong>{brl(variableBudget)}</strong>
              </div>
              <div>
                <span>Total utilizado</span>
                <strong>{brl(variableSpent)}</strong>
              </div>
              <div>
                <span>Restante</span>
                <strong style={{ color: variableRemaining < 0 ? "#b54747" : undefined }}>
                  {brl(variableRemaining)}
                </strong>
              </div>
              <div>
                <span>Previsão mensal da fatura</span>
                <strong>{brl(cardForecast)}</strong>
              </div>
            </div>

            <div className="progress dashboard-progress">
              <i
                style={{
                  width: `${Math.min(
                    100,
                    variableBudget > 0
                      ? (variableSpent / variableBudget) * 100
                      : 0
                  )}%`,
                }}
              />
            </div>
            <small>
              {variableRemaining < 0
                ? "O orçamento variável foi ultrapassado."
                : "O valor restante ainda está disponível para seus gastos variáveis."}
            </small>
          </section>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">PLANEJAMENTO</span>
            <h2>Organização e objetivos</h2>
          </div>
        </div>

        <div className="two-col dashboard-bottom">
          <section className="panel dashboard-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>Metas financeiras</h2>
                <p>Acompanhe o progresso das suas conquistas</p>
              </div>
              <span className="dashboard-panel-icon">03</span>
            </div>

            {goals.slice(0, 4).map((goal) => {
              const progress = goal.targetAmount
                ? Math.min(
                    100,
                    Math.max(
                      0,
                      (goal.currentAmount / goal.targetAmount) * 100
                    )
                  )
                : 0;

              return (
                <div className="dashboard-goal" key={goal.id}>
                  <div className="dashboard-goal-info">
                    <strong>{goal.name}</strong>
                    <span>{progress.toFixed(0)}%</span>
                  </div>
                  <div className="dashboard-goal-values">
                    <span>{brl(goal.currentAmount)}</span>
                    <span>Meta: {brl(goal.targetAmount)}</span>
                  </div>
                  <div className="progress dashboard-progress">
                    <i style={{ width: `${progress}%` }} />
                  </div>
                </div>
              );
            })}

            {goals.length === 0 && (
              <div className="dashboard-empty">
                <span>Suas conquistas começam com um objetivo.</span>
                <p>Nenhuma meta cadastrada.</p>
              </div>
            )}
          </section>

          <section className="panel dashboard-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>Resumo do período</h2>
                <p>Indicadores do seu planejamento financeiro</p>
              </div>
              <span className="dashboard-panel-icon">04</span>
            </div>

            <div className="dashboard-summary">
              <div>
                <span>Despesas fixas previstas</span>
                <strong>{brl(m.recurringExpenses)}</strong>
              </div>
              <div>
                <span>Valor poupado</span>
                <strong>{brl(m.saved)}</strong>
              </div>
              <div>
                <span>Comprometimento da renda</span>
                <strong>
                  {pct(m.income > 0 ? m.expenses / m.income : 0)}
                </strong>
              </div>
              <div>
                <span>Limite total dos cartões</span>
                <strong>{brl(m.totalLimit)}</strong>
              </div>
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}

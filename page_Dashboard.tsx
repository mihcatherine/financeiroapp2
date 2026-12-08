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
} from "./domain_calculations";

import type {
  Card,
  Goal,
  Investment,
  Settings,
  Transaction,
} from "./domain_types";

export default function Dashboard({
  transactions,
  cards,
  goals,
  investments,
  settings,
}: {
  transactions: Transaction[];
  cards: Card[];
  goals: Goal[];
  investments: Investment[];
  settings: Settings;
}) {
  const now = new Date();

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const m = metrics(transactions, cards, settings, year, month);

  const categories = useMemo(
    () =>
      Object.entries(
        monthlyTransactions(transactions, year, month)
          .filter((t) => t.type === "Saída")
          .reduce<Record<string, number>>((a, t) => {
            a[t.category] =
              (a[t.category] || 0) + installmentAmount(t);
            return a;
          }, {})
      ).map(([name, value]) => ({ name, value })),
    [transactions, year, month]
  );

  const months = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const d = new Date(year, month - 1 - i, 1);
        const mm = d.getMonth() + 1;
        const yy = d.getFullYear();

        const x = metrics(
          transactions,
          cards,
          settings,
          yy,
          mm
        );

        return {
          name: `${String(mm).padStart(2, "0")}/${String(yy).slice(-2)}`,
          renda: x.income,
          gastos: x.expenses,
          investimentos: x.investments,
        };
      }).reverse(),
    [transactions, cards, settings, year, month]
  );

  const investedPatrimony =
    investments.reduce((a, i) => a + i.initialAmount, 0) +
    transactions
      .filter((t) => t.type === "Investimento")
      .reduce((a, t) => a + t.amount, 0);

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <span className="dashboard-eyebrow">
            SUA VIDA FINANCEIRA
          </span>
          <h1>Visão geral</h1>
          <p>Acompanhe seu dinheiro e seus objetivos em um só lugar.</p>
        </div>

        <div className="dashboard-filters">
          <label>
            <span>Mês</span>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((value) => (
                <option key={value} value={value}>
                  {monthName(value)}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Ano</span>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {Array.from({ length: 11 }, (_, i) => 2025 + i).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">RESUMO DO PERÍODO</span>
          <h2>{monthName(month)} de {year}</h2>
          <p>Pequenas escolhas constroem grandes conquistas.</p>
        </div>

        <div className="dashboard-welcome-balance">
          <span>Saldo disponível</span>
          <strong>{brl(m.available)}</strong>
          <small>Resultado do período selecionado</small>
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
          <Kpi label="Saldo disponível" value={brl(m.available)} />
          <Kpi label="Renda no mês" value={brl(m.income)} />
          <Kpi label="Gastos no mês" value={brl(m.expenses)} />
          <Kpi label="Investido no mês" value={brl(m.investments)} />
          <Kpi label="Limite disponível" value={brl(m.availableLimit)} />
          <Kpi label="Fatura / Cartão" value={brl(m.cardSpend)} />
          <Kpi label="Patrimônio investido" value={brl(investedPatrimony)} />
          <Kpi
            label="% poupado"
            value={pct(m.income ? m.saved / m.income : 0)}
          />
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">ANÁLISE FINANCEIRA</span>
            <h2>Movimentação do dinheiro</h2>
          </div>
          <span className="dashboard-period-tag">
            {monthName(month)} / {year}
          </span>
        </div>

        <div className="chart-grid dashboard-charts">
          <section className="panel dashboard-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>Evolução mensal</h2>
                <p>Comparativo de renda, gastos e investimentos</p>
              </div>
              <span className="dashboard-panel-icon">01</span>
            </div>

            <div className="chart dashboard-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={months}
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
                    name="Renda"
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

            {goals.slice(0, 4).map((g) => {
              const progress = g.targetAmount
                ? Math.min(
                    100,
                    Math.max(0, (g.currentAmount / g.targetAmount) * 100)
                  )
                : 0;

              return (
                <div className="dashboard-goal" key={g.id}>
                  <div className="dashboard-goal-info">
                    <strong>{g.name}</strong>
                    <span>{progress.toFixed(0)}%</span>
                  </div>

                  <div className="dashboard-goal-values">
                    <span>{brl(g.currentAmount)}</span>
                    <span>Meta: {brl(g.targetAmount)}</span>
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
                <p>Indicadores do seu planejamento</p>
              </div>
              <span className="dashboard-panel-icon">04</span>
            </div>

            <div className="dashboard-summary">
              <div>
                <span>Despesas fixas</span>
                <strong>{brl(0)}</strong>
              </div>

              <div>
                <span>Valor guardado</span>
                <strong>{brl(m.saved)}</strong>
              </div>

              <div>
                <span>Comprometimento da renda</span>
                <strong>
                  {pct(m.income ? m.expenses / m.income : 0)}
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

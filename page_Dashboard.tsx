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

  const m = metrics(
    transactions,
    cards,
    settings,
    year,
    month
  );

  const categories = useMemo(
    () =>
      Object.entries(
        monthlyTransactions(
          transactions,
          year,
          month
        )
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

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Visão geral da sua vida financeira.</p>
        </div>

        <div className="period">
          <select
            value={year}
            onChange={(e) => setYear(+e.target.value)}
          >
            {Array.from(
              { length: 11 },
              (_, i) => 2025 + i
            ).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>

          <select
            value={month}
            onChange={(e) => setMonth(+e.target.value)}
          >
            {Array.from(
              { length: 12 },
              (_, i) => i + 1
            ).map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="kpi-grid">
        <Kpi
          label="Saldo disponível"
          value={brl(m.available)}
        />

        <Kpi
          label="Gastos no mês"
          value={brl(m.expenses)}
        />

        <Kpi
          label="Investido no mês"
          value={brl(m.investments)}
        />

        <Kpi
          label="Renda no mês"
          value={brl(m.income)}
        />

        <Kpi
          label="Limite disponível"
          value={brl(m.availableLimit)}
        />

        <Kpi
          label="Fatura / Cartão"
          value={brl(m.cardSpend)}
        />

        <Kpi
          label="Patrimônio investido"
          value={brl(
            investments.reduce(
              (a, i) => a + i.initialAmount,
              0
            ) +
              transactions
                .filter((t) => t.type === "Investimento")
                .reduce((a, t) => a + t.amount, 0)
          )}
        />

        <Kpi
          label="% poupado"
          value={pct(m.income ? m.saved / m.income : 0)}
        />
      </div>

      <div className="chart-grid">
        <section className="panel">
          <div className="panel-title">
            <h2>Renda x Gastos x Investimentos</h2>
          </div>

          <div className="chart">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={months}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />

                <Tooltip
                  formatter={(v: any) => brl(v)}
                />

                <Line
                  type="monotone"
                  dataKey="renda"
                  strokeWidth={2}
                />

                <Line
                  type="monotone"
                  dataKey="gastos"
                  strokeWidth={2}
                />

                <Line
                  type="monotone"
                  dataKey="investimentos"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <div className="panel-title">
            <h2>Gastos por categoria</h2>
          </div>

          <div className="chart">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={categories}>
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis
                  dataKey="name"
                  angle={-20}
                  textAnchor="end"
                  height={55}
                />

                <YAxis />

                <Tooltip
                  formatter={(v: any) => brl(v)}
                />

                <Bar dataKey="value" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="two-col">
        <section className="panel">
          <h2>Metas</h2>

          {goals.slice(0, 4).map((g) => (
            <div className="goal-row" key={g.id}>
              <div>
                <b>{g.name}</b>

                <span>
                  {brl(g.currentAmount)} de{" "}
                  {brl(g.targetAmount)}
                </span>
              </div>

              <div className="progress">
                <i
                  style={{
                    width: `${
                      Math.min(
                        100,
                        g.targetAmount
                          ? (g.currentAmount / g.targetAmount) * 100
                          : 0
                      )
                    }%`,
                  }}
                />
              </div>
            </div>
          ))}

          {goals.length === 0 && (
            <p>Nenhuma meta cadastrada.</p>
          )}
        </section>

        <section className="panel">
          <h2>Resumo do período</h2>

          <div className="summary-list">
            <div>
              <span>Despesas fixas</span>
              <b>{brl(0)}</b>
            </div>

            <div>
              <span>Valor guardado</span>
              <b>{brl(m.saved)}</b>
            </div>

            <div>
              <span>Comprometimento da renda</span>
              <b>
                {pct(
                  m.income
                    ? m.expenses / m.income
                    : 0
                )}
              </b>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

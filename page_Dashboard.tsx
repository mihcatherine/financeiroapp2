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
  recurringMonthlyAmount,
} from "./domain_calculations";

import type {
  Card,
  Goal,
  Investment,
  RecurringExpense,
  Settings,
  Transaction,
} from "./domain_types";

type Props = {
  transactions: Transaction[];
  cards: Card[];
  goals: Goal[];
  investments: Investment[];
  recurring: RecurringExpense[];
  settings: Settings;
};

export default function Dashboard({
  transactions,
  cards,
  goals,
  investments,
  recurring,
  settings,
}: Props) {
  const now = new Date();

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const currentMetrics = metrics(
    transactions,
    cards,
    settings,
    year,
    month
  );

  const categories = useMemo(() => {
    const values = monthlyTransactions(
      transactions,
      year,
      month
    )
      .filter((transaction) => transaction.type === "Saída")
      .reduce<Record<string, number>>((result, transaction) => {
        const category =
          transaction.category || "Sem categoria";

        result[category] =
          (result[category] || 0) +
          installmentAmount(transaction);

        return result;
      }, {});

    return Object.entries(values).map(([name, value]) => ({
      name,
      value,
    }));
  }, [transactions, year, month]);

  const months = useMemo(() => {
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(
        year,
        month - 1 - index,
        1
      );

      const selectedMonth = date.getMonth() + 1;
      const selectedYear = date.getFullYear();

      const values = metrics(
        transactions,
        cards,
        settings,
        selectedYear,
        selectedMonth
      );

      return {
        name: `${String(selectedMonth).padStart(2, "0")}/${String(
          selectedYear
        ).slice(-2)}`,
        renda: values.income,
        gastos: values.expenses,
        investimentos: values.investments,
      };
    }).reverse();
  }, [transactions, cards, settings, year, month]);

  const monthlyRecurring = recurring.reduce(
    (total, item) =>
      total + recurringMonthlyAmount(item),
    0
  );

  /*
   * O patrimônio usa o saldo atual cadastrado em cada investimento.
   * Não soma novamente os lançamentos do tipo Investimento,
   * evitando duplicidade.
   */
  const investmentBalance = investments.reduce(
    (total, item) => {
      const currentAmount = Number(
        (item as Investment & { currentAmount?: number })
          .currentAmount
      );

      const initialAmount = Number(item.initialAmount || 0);

      return total +
        (Number.isFinite(currentAmount)
          ? currentAmount
          : initialAmount);
    },
    0
  );

  const savingsRate = currentMetrics.income > 0
    ? currentMetrics.saved / currentMetrics.income
    : 0;

  const expenseCommitment = currentMetrics.income > 0
    ? currentMetrics.expenses / currentMetrics.income
    : 0;

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>dashboard</h1>
          <p>visão geral da sua vida financeira.</p>
        </div>

        <div className="period">
          <select
            value={year}
            onChange={(event) =>
              setYear(Number(event.target.value))
            }
          >
            {Array.from(
              { length: 11 },
              (_, index) => 2025 + index
            ).map((selectedYear) => (
              <option
                key={selectedYear}
                value={selectedYear}
              >
                {selectedYear}
              </option>
            ))}
          </select>

          <select
            value={month}
            onChange={(event) =>
              setMonth(Number(event.target.value))
            }
          >
            {Array.from(
              { length: 12 },
              (_, index) => index + 1
            ).map((selectedMonth) => (
              <option
                key={selectedMonth}
                value={selectedMonth}
              >
                {monthName(selectedMonth)}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="kpi-grid">
        <Kpi
          label="saldo disponível"
          value={brl(currentMetrics.available)}
        />

        <Kpi
          label="gasto no mês"
          value={brl(currentMetrics.expenses)}
        />

        <Kpi
          label="investido no mês"
          value={brl(currentMetrics.investments)}
        />

        <Kpi
          label="renda no mês"
          value={brl(currentMetrics.income)}
        />

        <Kpi
          label="limite disponível"
          value={brl(currentMetrics.availableLimit)}
        />

        <Kpi
          label="fatura / cartão no mês"
          value={brl(currentMetrics.cardSpend)}
        />

        <Kpi
          label="patrimônio investido"
          value={brl(investmentBalance)}
        />

        <Kpi
          label="% poupado"
          value={pct(savingsRate)}
        />
      </div>

      <div className="chart-grid">
        <section className="panel">
          <div className="panel-title">
            <h2>renda x gastos x investimentos</h2>
          </div>

          <div className="chart">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={months}>
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="name" />

                <YAxis />

                <Tooltip
                  formatter={(value: any) => brl(Number(value))}
                />

                <Line
                  type="monotone"
                  dataKey="renda"
                  name="renda"
                  strokeWidth={2}
                />

                <Line
                  type="monotone"
                  dataKey="gastos"
                  name="gastos"
                  strokeWidth={2}
                />

                <Line
                  type="monotone"
                  dataKey="investimentos"
                  name="investimentos"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <div className="panel-title">
            <h2>gastos por categoria</h2>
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
                  formatter={(value: any) => brl(Number(value))}
                />

                <Bar dataKey="value" name="gastos" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="two-col">
        <section className="panel">
          <h2>metas</h2>

          {goals.slice(0, 4).map((goal) => {
            const progress = goal.targetAmount > 0
              ? Math.min(
                  100,
                  Math.max(
                    0,
                    (goal.currentAmount / goal.targetAmount) * 100
                  )
                )
              : 0;

            return (
              <div className="goal-row" key={goal.id}>
                <div>
                  <b>{goal.name}</b>

                  <span>
                    {brl(goal.currentAmount)} de{" "}
                    {brl(goal.targetAmount)}
                  </span>
                </div>

                <div className="progress">
                  <i
                    style={{
                      width: `${progress}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}

          {goals.length === 0 && (
            <p>Nenhuma meta cadastrada.</p>
          )}
        </section>

        <section className="panel">
          <h2>resumo do período</h2>

          <div className="summary-list">
            <div>
              <span>despesas recorrentes previstas</span>
              <b>{brl(monthlyRecurring)}</b>
            </div>

            <div>
              <span>valor guardado</span>
              <b>{brl(currentMetrics.saved)}</b>
            </div>

            <div>
              <span>comprometimento da renda</span>
              <b>{pct(expenseCommitment)}</b>
            </div>

            <div>
              <span>saldo após despesas e investimentos</span>
              <b>{brl(currentMetrics.available)}</b>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

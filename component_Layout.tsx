import { ReactNode } from "react";
import {
  CreditCard,
  Goal,
  Home,
  LogOut,
  PiggyBank,
  Receipt,
  Settings,
  Wallet,
} from "lucide-react";

const nav = [
  ["dashboard", "Dashboard", Home],
  ["transactions", "Lançamentos", Receipt],
  ["cards", "Cartões", CreditCard],
  ["investments", "Investimentos", PiggyBank],
  ["goals", "Metas", Goal],
  ["recurring", "Despesas fixas", Wallet],
  ["settings", "Configurações", Settings],
] as const;

export default function Layout({
  page,
  setPage,
  onLogout,
  children,
}: {
  page: string;
  setPage: (p: string) => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <img
              src="/financeiroapp/logo.svg"
              alt="Logo Organização Financeira"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
              }}
            />
          </div>

          <div className="brand-name">
            <b>ORGANIZAÇÃO</b>
            <span>F I N A N C E I R A</span>
          </div>
        </div>

        <nav>
          {nav.map(([id, label, Icon]) => (
            <button
              className={page === id ? "nav-item active" : "nav-item"}
              key={id}
              onClick={() => setPage(id)}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>

        <button className="nav-item logout" onClick={onLogout}>
          <LogOut size={19} />
          sair
        </button>
      </aside>

      <main className="main">{children}</main>
    </div>
  );
}

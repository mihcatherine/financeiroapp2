import { useState } from "react";
import { login, register, requestPasswordReset } from "./service_auth";

export default function Auth({ onSuccess }: { onSuccess: () => void }) {
  const [mode, setMode] = useState<"login" | "register" | "recovery">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "login") {
        await login(email, password);
      } else if (mode === "register") {
        await register(name, email, password);
      } else {
        await requestPasswordReset(
          email,
          `${window.location.origin}/reset-password`
        );
      }

      if (mode !== "recovery") {
        onSuccess();
      } else {
        setMode("login");
      }
    } catch (err: any) {
      setError(
        err?.message ?? "Não foi possível concluir a operação."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand centered">
          <div className="brand-mark">O</div>
          <div>
            <b>Organização</b>
            <span>Financeira</span>
          </div>
        </div>

        <h1>
          {mode === "login"
            ? "Entrar"
            : mode === "register"
              ? "Criar conta"
              : "Recuperar senha"}
        </h1>

        <p className="muted">
          {mode === "login"
            ? "Seu dinheiro, organizado em um só lugar."
            : mode === "register"
              ? "Crie sua conta e comece a organizar sua vida financeira."
              : "Enviaremos as instruções para o seu e-mail."}
        </p>

        <form onSubmit={submit}>
          {mode === "register" && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome"
              required
            />
          )}

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail"
            required
          />

          {mode !== "recovery" && (
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha"
              minLength={8}
              required
            />
          )}

          {error && <div className="error">{error}</div>}

          <button
            className="primary wide"
            disabled={loading}
          >
            {loading
              ? "Aguarde..."
              : mode === "login"
                ? "Entrar"
                : mode === "register"
                  ? "Criar conta"
                  : "Enviar instruções"}
          </button>
        </form>

        <div className="auth-links">
          {mode === "login" && (
            <>
              <button onClick={() => setMode("register")}>
                Criar conta
              </button>

              <button onClick={() => setMode("recovery")}>
                Esqueci minha senha
              </button>
            </>
          )}

          {mode !== "login" && (
            <button onClick={() => setMode("login")}>
              Voltar para entrar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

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
      if (mode === "login") await login(email, password);
      else if (mode === "register") await register(name, email, password);
      else
        await requestPasswordReset(
          email,
          `${window.location.origin}/reset-password`
        );

      if (mode !== "recovery") onSuccess();
      else setMode("login");
    } catch (err: any) {
      setError(err?.message ?? "não foi possível concluir a operação.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand centered">
          <img
            src="/financeiroapp/logo.svg"
            alt="Logo Organização Financeira"
            style={{
              width: "88px",
              height: "88px",
              objectFit: "contain",
              display: "block",
              margin: "0 auto 12px",
            }}
          />
          <div>
            <b>organização</b>
            <span>financeira</span>
          </div>
        </div>

        <h1>
          {mode === "login"
            ? "entrar"
            : mode === "register"
              ? "criar conta"
              : "recuperar senha"}
        </h1>

        <p className="muted">
          {mode === "login"
            ? "seu dinheiro, organizado em um só lugar."
            : mode === "register"
              ? "crie sua conta e comece a organizar sua vida financeira."
              : "enviaremos as instruções para o seu e-mail."}
        </p>

        <form onSubmit={submit}>
          {mode === "register" && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="nome"
              required
            />
          )}

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e-mail"
            required
          />

          {mode !== "recovery" && (
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="senha"
              minLength={8}
              required
            />
          )}

          {error && <div className="error">{error}</div>}

          <button className="primary wide" disabled={loading}>
            {loading
              ? "aguarde..."
              : mode === "login"
                ? "entrar"
                : mode === "register"
                  ? "criar conta"
                  : "enviar instruções"}
          </button>
        </form>

        <div className="auth-links">
          {mode === "login" && (
            <>
              <button onClick={() => setMode("register")}>criar conta</button>
              <button onClick={() => setMode("recovery")}>
                esqueci minha senha
              </button>
            </>
          )}

          {mode !== "login" && (
            <button onClick={() => setMode("login")}>
              voltar para entrar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

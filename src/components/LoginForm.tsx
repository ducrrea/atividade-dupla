"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ChefHat, Eye, EyeOff, UtensilsCrossed } from "lucide-react";
import { requestJson } from "@/lib/clientApi";
import { UserRole } from "@/types";
import styles from "./LoginForm.module.scss";

interface LoginResponse {
  user: {
    role: UserRole;
  };
}

const ROLE_HOME: Record<UserRole, string> = {
  gerente: "/gerente",
  garcom: "/salao",
  cozinha: "/cozinha",
};

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { user } = await requestJson<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, senha }),
      });
      router.replace(ROLE_HOME[user.role]);
      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível entrar."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <div className={styles.brandIcon}>
          <UtensilsCrossed size={25} />
        </div>
        <p className={styles.kicker}>Pequeno Bistrô</p>
        <h1>Sabor Local</h1>
        <p className={styles.intro}>
          Entre para acompanhar o salão, a cozinha e os pedidos da casa.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="seu@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="senha">Senha</label>
          <div className={styles.passwordField}>
            <input
              id="senha"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Digite sua senha"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              required
            />
            <button
              type="button"
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <button className={styles.submit} type="submit" disabled={loading}>
            {loading ? "Entrando..." : "Entrar no sistema"}
          </button>
        </form>

        <div className={styles.footer}>
          <ChefHat size={17} />
          <span>Um serviço mais leve, do pedido à mesa.</span>
        </div>
      </section>
    </main>
  );
}

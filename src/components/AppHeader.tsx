"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  UtensilsCrossed,
} from "lucide-react";
import { SessionUser, UserRole } from "@/types";
import styles from "./AppHeader.module.scss";

interface AppHeaderProps {
  user: SessionUser;
}

const ROLE_LABELS: Record<UserRole, string> = {
  gerente: "Gerente",
  garcom: "Garçom",
  cozinha: "Cozinha",
};

export function AppHeader({ user }: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navLinks = [
    ...(user.role === "gerente"
      ? [
          {
            href: "/gerente",
            label: "Painel Gerente",
            icon: LayoutDashboard,
          },
        ]
      : []),
    ...(user.role === "gerente" || user.role === "garcom"
      ? [
          {
            href: "/salao",
            label: "Salão & Pedidos",
            icon: ClipboardList,
          },
        ]
      : []),
    {
      href: "/cozinha",
      label: "Cozinha",
      icon: ChefHat,
    },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <div className={styles.brandMark}>
            <UtensilsCrossed size={20} />
          </div>
          <div>
            <div className={styles.brandTitle}>Pequeno Bistrô Sabor Local</div>
            <div className={styles.brandSub}>Gestão de Pedidos &amp; Cozinha</div>
          </div>
        </div>

        <nav className={styles.nav} aria-label="Navegação principal">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${
                  active ? styles.navLinkActive : ""
                }`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.userArea}>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user.nome}</span>
            <span className={styles.userRole}>{ROLE_LABELS[user.role]}</span>
          </div>
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Sair</span>
          </button>
        </div>
      </div>
    </header>
  );
}

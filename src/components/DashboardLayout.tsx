import { ReactNode } from "react";
import { AppHeader } from "@/components/AppHeader";
import { SessionUser } from "@/types";
import styles from "./DashboardLayout.module.scss";

interface DashboardLayoutProps {
  user: SessionUser;
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}

export function DashboardLayout({
  user,
  eyebrow,
  title,
  description,
  children,
}: DashboardLayoutProps) {
  return (
    <>
      <AppHeader user={user} />
      <main className={styles.main}>
        <div className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>{eyebrow}</p>
            <h1>{title}</h1>
            <p className={styles.description}>{description}</p>
          </div>
          <span className={styles.date}>
            {new Intl.DateTimeFormat("pt-BR", {
              weekday: "long",
              day: "numeric",
              month: "long",
            }).format(new Date())}
          </span>
        </div>
        {children}
      </main>
    </>
  );
}

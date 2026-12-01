import { CheckCircle2, Clock, Flame, Lock, Receipt } from "lucide-react";
import { OrderStatus } from "@/types";
import styles from "./StatusBadge.module.scss";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  if (status === "Recebido") {
    return (
      <span className={styles.recebido}>
        <Clock size={13} />
        Recebido
      </span>
    );
  }
  if (status === "Em Preparo") {
    return (
      <span className={styles.emPreparo}>
        <Flame size={13} />
        Em Preparo
      </span>
    );
  }
  return (
    <span className={styles.entregue}>
      <CheckCircle2 size={13} />
      Entregue
    </span>
  );
}

export function BillStatusBadge({ closed }: { closed: boolean }) {
  if (closed) {
    return (
      <span className={styles.contaFechada}>
        <Lock size={12} />
        Conta Fechada
      </span>
    );
  }
  return (
    <span className={styles.contaAberta}>
      <Receipt size={12} />
      Conta Aberta
    </span>
  );
}

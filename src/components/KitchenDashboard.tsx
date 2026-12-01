"use client";

import { useCallback, useEffect, useState } from "react";
import { ChefHat, CircleCheck, Flame, RefreshCw, Timer } from "lucide-react";
import { requestJson } from "@/lib/clientApi";
import { formatElapsedMinutes } from "@/lib/orderUtils";
import { OrderDTO, OrderStatus } from "@/types";
import { OrderStatusBadge } from "./StatusBadge";
import styles from "./KitchenDashboard.module.scss";

interface OrdersResponse {
  orders: OrderDTO[];
}

export function KitchenDashboard() {
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadOrders = useCallback(async () => {
    const { orders: latestOrders } = await requestJson<OrdersResponse>(
      "/api/orders?status=Recebido,Em%20Preparo&sort=asc"
    );
    setOrders(latestOrders);
    setError("");
    setLastUpdated(new Date());
  }, []);

  useEffect(() => {
    loadOrders()
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar a fila."))
      .finally(() => setLoading(false));

    const intervalId = window.setInterval(() => {
      loadOrders().catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : "Não foi possível atualizar a fila.");
      });
    }, 15000);

    return () => window.clearInterval(intervalId);
  }, [loadOrders]);

  async function updateStatus(order: OrderDTO, status: OrderStatus) {
    setPendingId(order._id);
    setError("");
    try {
      await requestJson<{ order: OrderDTO }>(`/api/orders/${order._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadOrders();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Não foi possível atualizar o pedido.");
    } finally {
      setPendingId(null);
    }
  }

  const received = orders.filter((order) => order.status === "Recebido").length;
  const preparing = orders.filter((order) => order.status === "Em Preparo").length;

  return (
    <div className={styles.content}>
      <section className={styles.toolbar}>
        <div className={styles.queueStats}>
          <div className={styles.stat}>
            <span className={styles.statIcon}><ChefHat size={18} /></span>
            <span><strong>{orders.length}</strong><small>na fila</small></span>
          </div>
          <div className={styles.stat}>
            <span className={`${styles.statIcon} ${styles.receivedIcon}`}><Timer size={18} /></span>
            <span><strong>{received}</strong><small>aguardando</small></span>
          </div>
          <div className={styles.stat}>
            <span className={`${styles.statIcon} ${styles.preparingIcon}`}><Flame size={18} /></span>
            <span><strong>{preparing}</strong><small>em preparo</small></span>
          </div>
        </div>
        <div className={styles.refreshInfo}>
          {lastUpdated && <span>Atualizado às {lastUpdated.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>}
          <button type="button" onClick={() => loadOrders().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Falha ao atualizar."))} aria-label="Atualizar fila">
            <RefreshCw size={16} /> Atualizar
          </button>
        </div>
      </section>

      {error && <p className={styles.alertError} role="alert">{error}</p>}

      {loading ? (
        <div className={styles.emptyState}><span className={styles.loader} /><strong>Preparando a fila...</strong></div>
      ) : orders.length === 0 ? (
        <div className={styles.emptyState}>
          <CircleCheck size={30} />
          <strong>Fila em dia!</strong>
          <span>Os novos pedidos aparecem aqui automaticamente.</span>
        </div>
      ) : (
        <section className={styles.queue} aria-label="Pedidos em ordem de chegada">
          {orders.map((order, index) => {
            const isWaiting = order.status === "Recebido";
            return (
              <article className={`${styles.ticket} ${isWaiting ? styles.waiting : styles.inProgress}`} key={order._id}>
                <div className={styles.ticketHeader}>
                  <div className={styles.ticketNumber}>
                    <span>#{String(order.numeroPedido).padStart(3, "0")}</span>
                    <span className={styles.sequence}>Fila {String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>

                <div className={styles.ticketMeta}>
                  <span className={styles.tableNumber}>Mesa {String(order.mesa).padStart(2, "0")}</span>
                  <span><Timer size={14} /> {formatElapsedMinutes(order.recebidoEm)}</span>
                </div>

                <ul className={styles.items}>
                  {order.itens.map((item, itemIndex) => (
                    <li key={`${order._id}-${item.menuItemId}-${itemIndex}`}>
                      <strong>{item.quantidade}<span>×</span></strong>
                      <div><span>{item.nome}</span>{item.observacao && <small>{item.observacao}</small>}</div>
                    </li>
                  ))}
                </ul>

                {order.observacaoGeral && (
                  <div className={styles.generalNote}>
                    <span>Observação</span>
                    <p>{order.observacaoGeral}</p>
                  </div>
                )}

                <div className={styles.ticketFooter}>
                  <span>Garçom: {order.garcomNome}</span>
                  {isWaiting ? (
                    <button type="button" className={styles.startButton} disabled={pendingId === order._id} onClick={() => updateStatus(order, "Em Preparo")}>
                      <Flame size={16} /> {pendingId === order._id ? "Atualizando..." : "Iniciar preparo"}
                    </button>
                  ) : (
                    <button type="button" className={styles.doneButton} disabled={pendingId === order._id} onClick={() => updateStatus(order, "Entregue")}>
                      <CircleCheck size={16} /> {pendingId === order._id ? "Atualizando..." : "Marcar entregue"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
      <p className={styles.autoRefresh}>A fila é atualizada automaticamente a cada 15 segundos.</p>
    </div>
  );
}

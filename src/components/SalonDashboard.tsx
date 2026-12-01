"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Check, Minus, Plus, Receipt, ShoppingBag } from "lucide-react";
import { requestJson } from "@/lib/clientApi";
import { formatCurrencyBRL, formatElapsedMinutes } from "@/lib/orderUtils";
import { MenuItemDTO, OrderDTO } from "@/types";
import { BillStatusBadge, OrderStatusBadge } from "./StatusBadge";
import styles from "./SalonDashboard.module.scss";

interface MenuResponse { items: MenuItemDTO[]; }
interface OrdersResponse { orders: OrderDTO[]; }
interface CreatedOrderResponse { order: OrderDTO; }
interface CloseTableResponse { totalMesa: number; pedidosFechados: number; }

export function SalonDashboard() {
  const [menu, setMenu] = useState<MenuItemDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [table, setTable] = useState("1");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [includeService, setIncludeService] = useState(false);
  const [addSelections, setAddSelections] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    const [menuResponse, orderResponse] = await Promise.all([
      requestJson<MenuResponse>("/api/menu?disponivel=true"),
      requestJson<OrdersResponse>("/api/orders?contaFechada=false&sort=desc"),
    ]);
    setMenu(menuResponse.items);
    setOrders(orderResponse.orders);
  }, []);

  useEffect(() => {
    loadData()
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar os pedidos."))
      .finally(() => setLoading(false));
  }, [loadData]);

  const cartItems = useMemo(
    () => menu.filter((item) => (quantities[item._id] || 0) > 0),
    [menu, quantities]
  );
  const cartTotal = cartItems.reduce(
    (total, item) => total + item.preco * quantities[item._id],
    0
  );
  const tableGroups = useMemo(() => {
    const groups = new Map<number, OrderDTO[]>();
    for (const order of orders) {
      groups.set(order.mesa, [...(groups.get(order.mesa) || []), order]);
    }
    return Array.from(groups.entries()).sort(([mesaA], [mesaB]) => mesaA - mesaB);
  }, [orders]);

  function changeQuantity(itemId: string, delta: number) {
    setQuantities((current) => {
      const next = Math.max(0, (current[itemId] || 0) + delta);
      const updated = { ...current };
      if (next === 0) delete updated[itemId];
      else updated[itemId] = next;
      return updated;
    });
  }

  async function createOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { order } = await requestJson<CreatedOrderResponse>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          mesa: Number(table),
          observacaoGeral: note,
          itens: cartItems.map((item) => ({
            menuItemId: item._id,
            quantidade: quantities[item._id],
          })),
        }),
      });
      setQuantities({});
      setNote("");
      setNotice(`Pedido #${order.numeroPedido} enviado para a cozinha.`);
      await loadData();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Não foi possível registrar o pedido.");
    } finally {
      setSaving(false);
    }
  }

  async function addItemToOrder(order: OrderDTO) {
    const menuItemId = addSelections[order._id];
    if (!menuItemId) {
      setError("Selecione um item antes de adicioná-lo ao pedido.");
      return;
    }
    setError("");
    setNotice("");
    try {
      await requestJson<{ order: OrderDTO }>(`/api/orders/${order._id}`, {
        method: "PATCH",
        body: JSON.stringify({ addItems: [{ menuItemId, quantidade: 1 }] }),
      });
      setNotice(`Item adicionado ao pedido #${order.numeroPedido}.`);
      setAddSelections((current) => ({ ...current, [order._id]: "" }));
      await loadData();
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : "Não foi possível adicionar o item.");
    }
  }

  async function closeTable(mesa: number) {
    if (!window.confirm(`Fechar a conta da Mesa ${mesa}?`)) return;
    setError("");
    setNotice("");
    try {
      const result = await requestJson<CloseTableResponse>("/api/orders/close-table", {
        method: "POST",
        body: JSON.stringify({ mesa, incluirTaxaServico: includeService }),
      });
      setNotice(`Mesa ${mesa} fechada: ${result.pedidosFechados} pedido(s), total de ${formatCurrencyBRL(result.totalMesa)}.`);
      await loadData();
    } catch (closeError) {
      setError(closeError instanceof Error ? closeError.message : "Não foi possível fechar a conta.");
    }
  }

  return (
    <div className={styles.content}>
      {error && <p className={styles.alertError} role="alert">{error}</p>}
      {notice && <p className={styles.alertSuccess} role="status">{notice}</p>}

      <section className={styles.newOrder}>
        <div className={styles.sectionHeading}>
          <div className={styles.sectionIcon}><ShoppingBag size={19} /></div>
          <div>
            <p className={styles.eyebrow}>Novo atendimento</p>
            <h2>Montar pedido</h2>
          </div>
        </div>
        <form onSubmit={createOrder}>
          <div className={styles.orderControls}>
            <label>
              <span>Número da mesa</span>
              <input type="number" min="1" max="99" value={table} onChange={(event) => setTable(event.target.value)} required />
            </label>
            <label className={styles.noteField}>
              <span>Observação para a cozinha <small>(opcional)</small></span>
              <input maxLength={250} placeholder="Ex.: cliente com pressa" value={note} onChange={(event) => setNote(event.target.value)} />
            </label>
          </div>

          <div className={styles.menuChoices}>
            {loading ? <p className={styles.empty}>Carregando cardápio...</p> : menu.length === 0 ? (
              <p className={styles.empty}>Nenhum item disponível no momento.</p>
            ) : menu.map((item) => (
              <article className={styles.menuChoice} key={item._id}>
                <div>
                  <span>{item.categoria}</span>
                  <h3>{item.nome}</h3>
                  <strong>{formatCurrencyBRL(item.preco)}</strong>
                </div>
                <div className={styles.quantityControl}>
                  <button type="button" aria-label={`Remover uma unidade de ${item.nome}`} disabled={!quantities[item._id]} onClick={() => changeQuantity(item._id, -1)}><Minus size={15} /></button>
                  <span>{quantities[item._id] || 0}</span>
                  <button type="button" aria-label={`Adicionar uma unidade de ${item.nome}`} onClick={() => changeQuantity(item._id, 1)}><Plus size={15} /></button>
                </div>
              </article>
            ))}
          </div>

          <div className={styles.submitBar}>
            <p>{cartItems.reduce((sum, item) => sum + quantities[item._id], 0)} item(ns) <strong>{formatCurrencyBRL(cartTotal)}</strong></p>
            <button type="submit" className={styles.primaryButton} disabled={saving || cartItems.length === 0}>
              {saving ? "Enviando..." : <><Check size={17} /> Enviar pedido</>}
            </button>
          </div>
        </form>
      </section>

      <section className={styles.openOrders}>
        <div className={styles.openHeading}>
          <div>
            <p className={styles.eyebrow}>Acompanhamento</p>
            <h2>Contas em aberto <span>{orders.length}</span></h2>
          </div>
          <label className={styles.serviceFee}>
            <input type="checkbox" checked={includeService} onChange={(event) => setIncludeService(event.target.checked)} />
            Incluir 10% de serviço ao fechar
          </label>
        </div>

        {loading ? <p className={styles.empty}>Carregando pedidos...</p> : tableGroups.length === 0 ? (
          <div className={styles.emptyState}>
            <Receipt size={25} />
            <strong>Casa tranquila por enquanto</strong>
            <span>Os pedidos em aberto aparecerão aqui.</span>
          </div>
        ) : (
          <div className={styles.tableGrid}>
            {tableGroups.map(([mesa, mesaOrders]) => (
              <article className={styles.tableCard} key={mesa}>
                <div className={styles.tableHeading}>
                  <div><span>Mesa</span><strong>{String(mesa).padStart(2, "0")}</strong></div>
                  <button type="button" className={styles.closeTableButton} onClick={() => closeTable(mesa)}><Receipt size={15} /> Fechar conta</button>
                </div>
                {mesaOrders.map((order) => (
                  <div className={styles.order} key={order._id}>
                    <div className={styles.orderMeta}>
                      <strong>Pedido #{order.numeroPedido}</strong>
                      <span>{formatElapsedMinutes(order.recebidoEm)}</span>
                    </div>
                    <div className={styles.orderMeta}><OrderStatusBadge status={order.status} /><BillStatusBadge closed={order.contaFechada} /></div>
                    <ul>{order.itens.map((item, index) => (
                      <li key={`${order._id}-${item.menuItemId}-${index}`}>
                        <span>{item.quantidade} × {item.nome}</span>
                        <strong>{formatCurrencyBRL(item.precoUnitario * item.quantidade)}</strong>
                      </li>
                    ))}</ul>
                    {order.observacaoGeral && <p className={styles.orderNote}>Nota: {order.observacaoGeral}</p>}
                    <div className={styles.addItemRow}>
                      <select aria-label={`Adicionar item ao pedido ${order.numeroPedido}`} value={addSelections[order._id] || ""} onChange={(event) => setAddSelections((current) => ({ ...current, [order._id]: event.target.value }))}>
                        <option value="">Adicionar item...</option>
                        {menu.map((item) => <option value={item._id} key={item._id}>{item.nome} · {formatCurrencyBRL(item.preco)}</option>)}
                      </select>
                      <button type="button" aria-label={`Adicionar item ao pedido ${order.numeroPedido}`} onClick={() => addItemToOrder(order)}><Plus size={16} /></button>
                    </div>
                    <div className={styles.orderTotal}><span>Total parcial</span><strong>{formatCurrencyBRL(order.valorTotal)}</strong></div>
                  </div>
                ))}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

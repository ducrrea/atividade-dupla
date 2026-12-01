"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Check,
  CircleDollarSign,
  ClipboardList,
  Pencil,
  Plus,
  Soup,
  Trash2,
  X,
} from "lucide-react";
import { requestJson } from "@/lib/clientApi";
import { formatCurrencyBRL } from "@/lib/orderUtils";
import {
  MENU_CATEGORIES,
  MenuCategory,
  MenuItemDTO,
  ORDER_STATUSES,
  OrderStatus,
  RevenueSummaryDTO,
} from "@/types";
import { OrderStatusBadge } from "./StatusBadge";
import styles from "./ManagerDashboard.module.scss";

interface MenuResponse {
  items: MenuItemDTO[];
}

interface SummaryResponse {
  summary: RevenueSummaryDTO;
}

interface MenuForm {
  nome: string;
  preco: string;
  categoria: MenuCategory;
  descricao: string;
}

const EMPTY_FORM: MenuForm = {
  nome: "",
  preco: "",
  categoria: "Pratos Principais",
  descricao: "",
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  Recebido: "Recebidos",
  "Em Preparo": "Em preparo",
  Entregue: "Entregues",
};

export function ManagerDashboard() {
  const [items, setItems] = useState<MenuItemDTO[]>([]);
  const [summary, setSummary] = useState<RevenueSummaryDTO | null>(null);
  const [form, setForm] = useState<MenuForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    const [menuResponse, summaryResponse] = await Promise.all([
      requestJson<MenuResponse>("/api/menu"),
      requestJson<SummaryResponse>("/api/reports/summary"),
    ]);
    setItems(menuResponse.items);
    setSummary(summaryResponse.summary);
  }, []);

  useEffect(() => {
    loadData()
      .catch((loadError: unknown) => {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Não foi possível carregar o painel."
        );
      })
      .finally(() => setLoading(false));
  }, [loadData]);

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
  }

  function startEditing(item: MenuItemDTO) {
    setForm({
      nome: item.nome,
      preco: String(item.preco),
      categoria: item.categoria,
      descricao: item.descricao || "",
    });
    setEditingId(item._id);
    setNotice("");
    setError("");
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await requestJson<{ item: MenuItemDTO }>(
        editingId ? `/api/menu/${editingId}` : "/api/menu",
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify({
            ...form,
            preco: Number(form.preco.replace(",", ".")),
          }),
        }
      );
      await loadData();
      setNotice(editingId ? "Item atualizado." : "Item adicionado ao cardápio.");
      resetForm();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Não foi possível salvar o item."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(item: MenuItemDTO) {
    setError("");
    setNotice("");
    try {
      await requestJson<{ item: MenuItemDTO }>(`/api/menu/${item._id}`, {
        method: "PATCH",
        body: JSON.stringify({ disponivel: !item.disponivel }),
      });
      await loadData();
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Não foi possível atualizar a disponibilidade."
      );
    }
  }

  async function removeItem(item: MenuItemDTO) {
    if (!window.confirm(`Remover "${item.nome}" do cardápio?`)) return;
    setError("");
    setNotice("");
    try {
      await requestJson<{ ok: boolean }>(`/api/menu/${item._id}`, {
        method: "DELETE",
      });
      await loadData();
      setNotice("Item removido do cardápio.");
      if (editingId === item._id) resetForm();
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Não foi possível remover o item."
      );
    }
  }

  return (
    <div className={styles.content}>
      {error && <p className={styles.alertError} role="alert">{error}</p>}
      {notice && <p className={styles.alertSuccess} role="status">{notice}</p>}

      <section className={styles.metrics} aria-label="Resumo do restaurante">
        <article className={styles.metric}>
          <span className={styles.metricIcon}><CircleDollarSign size={19} /></span>
          <span className={styles.metricLabel}>Faturamento registrado</span>
          <strong>{summary ? formatCurrencyBRL(summary.faturamentoTotal) : "—"}</strong>
          <small>Contas fechadas e em aberto</small>
        </article>
        <article className={styles.metric}>
          <span className={styles.metricIcon}><ClipboardList size={19} /></span>
          <span className={styles.metricLabel}>Pedidos registrados</span>
          <strong>{summary?.totalPedidos ?? "—"}</strong>
          <small>Ticket médio {summary ? formatCurrencyBRL(summary.ticketMedio) : "—"}</small>
        </article>
        <article className={styles.metric}>
          <span className={styles.metricIcon}><Soup size={19} /></span>
          <span className={styles.metricLabel}>Contas em aberto</span>
          <strong>{summary?.contasAbertas ?? "—"}</strong>
          <small>Fechadas: {summary?.contasFechadas ?? "—"}</small>
        </article>
      </section>

      <section className={styles.overviewGrid}>
        <article className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <h2>Pedidos por etapa</h2>
              <p>Visão atual do fluxo de atendimento</p>
            </div>
          </div>
          <div className={styles.statusList}>
            {ORDER_STATUSES.map((status) => (
              <div className={styles.statusRow} key={status}>
                <OrderStatusBadge status={status} />
                <strong>{summary?.pedidosPorStatus[status] ?? "—"}</strong>
                <span>{STATUS_LABEL[status]}</span>
              </div>
            ))}
          </div>
        </article>

        <article className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <h2>Mais pedidos</h2>
              <p>Itens com maior quantidade vendida</p>
            </div>
          </div>
          {summary?.itensMaisPedidos.length ? (
            <ol className={styles.topItems}>
              {summary.itensMaisPedidos.map((item, index) => (
                <li key={`${item.nome}-${index}`}>
                  <span className={styles.rank}>{String(index + 1).padStart(2, "0")}</span>
                  <span className={styles.topItemName}>{item.nome}</span>
                  <span className={styles.topItemQuantity}>{item.quantidade} un.</span>
                  <strong>{formatCurrencyBRL(item.receita)}</strong>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.emptyHint}>{loading ? "Carregando..." : "Ainda não há vendas registradas."}</p>
          )}
        </article>
      </section>

      <section className={styles.menuSection}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.sectionEyebrow}>Operação</p>
            <h2>Cardápio</h2>
          </div>
          <span className={styles.itemCount}>{items.length} {items.length === 1 ? "item" : "itens"}</span>
        </div>

        <div className={styles.menuGrid}>
          <div className={styles.menuList}>
            {loading ? (
              <p className={styles.emptyHint}>Carregando itens do cardápio...</p>
            ) : items.length === 0 ? (
              <p className={styles.emptyHint}>Seu cardápio ainda está vazio. Cadastre o primeiro item.</p>
            ) : (
              items.map((item) => (
                <article className={styles.menuItem} key={item._id}>
                  <div className={styles.menuItemInfo}>
                    <span className={`${styles.availability} ${item.disponivel ? styles.available : styles.unavailable}`}>
                      {item.disponivel ? "Disponível" : "Indisponível"}
                    </span>
                    <h3>{item.nome}</h3>
                    <p>{item.descricao || item.categoria}</p>
                    <strong>{formatCurrencyBRL(item.preco)}</strong>
                  </div>
                  <div className={styles.itemActions}>
                    <button type="button" className={styles.secondaryButton} onClick={() => toggleAvailability(item)}>
                      {item.disponivel ? "Pausar" : "Ativar"}
                    </button>
                    <button type="button" className={styles.iconButton} aria-label={`Editar ${item.nome}`} onClick={() => startEditing(item)}>
                      <Pencil size={16} />
                    </button>
                    <button type="button" className={`${styles.iconButton} ${styles.deleteButton}`} aria-label={`Remover ${item.nome}`} onClick={() => removeItem(item)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>

          <form className={styles.formPanel} onSubmit={handleSave}>
            <div className={styles.formHeading}>
              <span className={styles.formIcon}>{editingId ? <Pencil size={17} /> : <Plus size={19} />}</span>
              <div>
                <h3>{editingId ? "Editar item" : "Novo item"}</h3>
                <p>{editingId ? "Atualize as informações do prato." : "Adicione uma opção ao cardápio."}</p>
              </div>
              {editingId && (
                <button type="button" className={styles.closeEdit} aria-label="Cancelar edição" onClick={resetForm}>
                  <X size={17} />
                </button>
              )}
            </div>
            <label htmlFor="item-nome">Nome do item</label>
            <input id="item-nome" value={form.nome} onChange={(event) => setForm({ ...form, nome: event.target.value })} minLength={2} maxLength={100} required />
            <div className={styles.formRow}>
              <div>
                <label htmlFor="item-preco">Preço (R$)</label>
                <input id="item-preco" type="number" inputMode="decimal" min="0.01" step="0.01" value={form.preco} onChange={(event) => setForm({ ...form, preco: event.target.value })} required />
              </div>
              <div>
                <label htmlFor="item-categoria">Categoria</label>
                <select id="item-categoria" value={form.categoria} onChange={(event) => setForm({ ...form, categoria: event.target.value as MenuCategory })}>
                  {MENU_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </div>
            </div>
            <label htmlFor="item-descricao">Descrição <span>(opcional)</span></label>
            <textarea id="item-descricao" rows={3} maxLength={250} value={form.descricao} onChange={(event) => setForm({ ...form, descricao: event.target.value })} />
            <button type="submit" className={styles.primaryButton} disabled={saving}>
              {saving ? "Salvando..." : editingId ? <><Check size={17} /> Salvar alterações</> : <><Plus size={17} /> Adicionar ao cardápio</>}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

import { MENU_CATEGORIES, ORDER_STATUSES, OrderStatus } from "@/types";

export interface CalculableOrderItem {
  precoUnitario: number;
  quantidade: number;
}

export interface OrderTotals {
  subtotal: number;
  taxaServico: number;
  valorTotal: number;
}

const SERVICE_FEE_RATE = 0.1;

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Calcula subtotal, taxa de serviço opcional (10%) e valor total do pedido.
 */
export function calculateOrderTotals(
  itens: CalculableOrderItem[],
  incluirTaxaServico = false
): OrderTotals {
  const subtotal = roundCurrency(
    itens.reduce((acc, item) => {
      const preco = Number(item.precoUnitario) || 0;
      const qtd = Number(item.quantidade) || 0;
      if (preco < 0 || qtd <= 0) return acc;
      return acc + preco * qtd;
    }, 0)
  );

  const taxaServico = incluirTaxaServico
    ? roundCurrency(subtotal * SERVICE_FEE_RATE)
    : 0;
  const valorTotal = roundCurrency(subtotal + taxaServico);

  return { subtotal, taxaServico, valorTotal };
}

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Recebido: ["Em Preparo", "Entregue"],
  "Em Preparo": ["Entregue"],
  Entregue: [],
};

/**
 * Valida se a transição de status do pedido segue o fluxo da cozinha.
 */
export function isValidStatusTransition(
  current: OrderStatus,
  next: OrderStatus
): boolean {
  if (current === next) return true;
  return ALLOWED_TRANSITIONS[current]?.includes(next) ?? false;
}

export function isValidOrderStatus(status: unknown): status is OrderStatus {
  return (
    typeof status === "string" &&
    (ORDER_STATUSES as readonly string[]).includes(status)
  );
}

export function isValidMenuCategory(category: unknown): boolean {
  return (
    typeof category === "string" &&
    (MENU_CATEGORIES as readonly string[]).includes(category)
  );
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value || 0);
}

export function formatElapsedMinutes(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 1) return "agora";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours}h ${rest}m`;
}

export const USER_ROLES = ["gerente", "garcom", "cozinha"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const MENU_CATEGORIES = [
  "Entradas",
  "Pratos Principais",
  "Sobremesas",
  "Bebidas",
] as const;
export type MenuCategory = (typeof MENU_CATEGORIES)[number];

export const ORDER_STATUSES = ["Recebido", "Em Preparo", "Entregue"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface SessionUser {
  id: string;
  nome: string;
  email: string;
  role: UserRole;
}

export interface MenuItemDTO {
  _id: string;
  nome: string;
  preco: number;
  categoria: MenuCategory;
  descricao?: string;
  disponivel: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderItemDTO {
  menuItemId: string;
  nome: string;
  precoUnitario: number;
  quantidade: number;
  observacao?: string;
}

export interface OrderDTO {
  _id: string;
  numeroPedido: number;
  mesa: number;
  garcomId: string;
  garcomNome: string;
  itens: OrderItemDTO[];
  observacaoGeral?: string;
  status: OrderStatus;
  subtotal: number;
  taxaServico: number;
  valorTotal: number;
  contaFechada: boolean;
  fechadaEm?: string | null;
  recebidoEm: string;
  preparoEm?: string | null;
  entregueEm?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RevenueSummaryDTO {
  faturamentoTotal: number;
  faturamentoContasFechadas: number;
  faturamentoEmAberto: number;
  totalPedidos: number;
  pedidosPorStatus: Record<OrderStatus, number>;
  contasFechadas: number;
  contasAbertas: number;
  ticketMedio: number;
  itensMaisPedidos: Array<{
    nome: string;
    quantidade: number;
    receita: number;
  }>;
}

import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  isValidOrderStatus,
  isValidStatusTransition,
} from "./orderUtils";

describe("calculateOrderTotals", () => {
  it("soma quantidade e preço sem aplicar taxa por padrão", () => {
    expect(
      calculateOrderTotals([
        { precoUnitario: 12.5, quantidade: 2 },
        { precoUnitario: 7, quantidade: 1 },
      ])
    ).toEqual({ subtotal: 32, taxaServico: 0, valorTotal: 32 });
  });

  it("aplica a taxa de serviço opcional com arredondamento monetário", () => {
    expect(
      calculateOrderTotals([{ precoUnitario: 19.99, quantidade: 1 }], true)
    ).toEqual({ subtotal: 19.99, taxaServico: 2, valorTotal: 21.99 });
  });
});

describe("transições de status do pedido", () => {
  it("permite avançar o fluxo e bloqueia retornar etapas concluídas", () => {
    expect(isValidStatusTransition("Recebido", "Em Preparo")).toBe(true);
    expect(isValidStatusTransition("Em Preparo", "Entregue")).toBe(true);
    expect(isValidStatusTransition("Entregue", "Em Preparo")).toBe(false);
    expect(isValidStatusTransition("Em Preparo", "Recebido")).toBe(false);
  });

  it("reconhece somente os status definidos para o pedido", () => {
    expect(isValidOrderStatus("Recebido")).toBe(true);
    expect(isValidOrderStatus("Cancelado")).toBe(false);
  });
});

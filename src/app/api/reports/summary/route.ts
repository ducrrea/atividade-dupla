import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { OrderStatus, RevenueSummaryDTO } from "@/types";

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!hasRole(user, ["gerente"])) {
    return NextResponse.json(
      { error: "Apenas o gerente pode visualizar o faturamento." },
      { status: 403 }
    );
  }

  try {
    await connectDB();
    const orders = await Order.find().lean();

    const pedidosPorStatus: Record<OrderStatus, number> = {
      Recebido: 0,
      "Em Preparo": 0,
      Entregue: 0,
    };

    let faturamentoTotal = 0;
    let faturamentoContasFechadas = 0;
    let faturamentoEmAberto = 0;
    let contasFechadas = 0;
    let contasAbertas = 0;

    const itemStats = new Map<string, { nome: string; quantidade: number; receita: number }>();

    for (const order of orders) {
      pedidosPorStatus[order.status] = (pedidosPorStatus[order.status] || 0) + 1;
      faturamentoTotal += order.valorTotal;

      if (order.contaFechada) {
        contasFechadas += 1;
        faturamentoContasFechadas += order.valorTotal;
      } else {
        contasAbertas += 1;
        faturamentoEmAberto += order.valorTotal;
      }

      for (const item of order.itens) {
        const current = itemStats.get(item.nome) ?? {
          nome: item.nome,
          quantidade: 0,
          receita: 0,
        };
        current.quantidade += item.quantidade;
        current.receita += item.precoUnitario * item.quantidade;
        itemStats.set(item.nome, current);
      }
    }

    const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

    const itensMaisPedidos = Array.from(itemStats.values())
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 5)
      .map((item) => ({
        ...item,
        receita: round(item.receita),
      }));

    const summary: RevenueSummaryDTO = {
      faturamentoTotal: round(faturamentoTotal),
      faturamentoContasFechadas: round(faturamentoContasFechadas),
      faturamentoEmAberto: round(faturamentoEmAberto),
      totalPedidos: orders.length,
      pedidosPorStatus,
      contasFechadas,
      contasAbertas,
      ticketMedio:
        orders.length > 0 ? round(faturamentoTotal / orders.length) : 0,
      itensMaisPedidos,
    };

    return NextResponse.json({ summary }, { status: 200 });
  } catch (error) {
    console.error("Erro ao gerar relatório de faturamento:", error);
    return NextResponse.json(
      { error: "Erro ao gerar resumo de faturamento." },
      { status: 500 }
    );
  }
}

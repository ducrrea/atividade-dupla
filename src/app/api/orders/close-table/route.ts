import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { calculateOrderTotals } from "@/lib/orderUtils";
import { Order } from "@/models/Order";

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!hasRole(user, ["garcom", "gerente"])) {
    return NextResponse.json(
      { error: "Apenas garçons e gerentes podem fechar a conta da mesa." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const mesa = Number(body?.mesa);
    const incluirTaxaServico = Boolean(body?.incluirTaxaServico);

    if (!Number.isInteger(mesa) || mesa < 1 || mesa > 99) {
      return NextResponse.json(
        { error: "Número de mesa inválido." },
        { status: 400 }
      );
    }

    await connectDB();
    const openOrders = await Order.find({ mesa, contaFechada: false });

    if (openOrders.length === 0) {
      return NextResponse.json(
        { error: `Não há pedidos em aberto para a Mesa ${mesa}.` },
        { status: 404 }
      );
    }

    const closedAt = new Date();
    let totalMesa = 0;

    for (const order of openOrders) {
      const totals = calculateOrderTotals(order.itens, incluirTaxaServico);
      order.subtotal = totals.subtotal;
      order.taxaServico = totals.taxaServico;
      order.valorTotal = totals.valorTotal;
      order.contaFechada = true;
      order.fechadaEm = closedAt;
      totalMesa += totals.valorTotal;
      await order.save();
    }

    return NextResponse.json(
      {
        mesa,
        pedidosFechados: openOrders.length,
        totalMesa: Math.round(totalMesa * 100) / 100,
        fechadaEm: closedAt.toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao fechar conta da mesa:", error);
    return NextResponse.json(
      { error: "Erro ao fechar a conta da mesa." },
      { status: 500 }
    );
  }
}

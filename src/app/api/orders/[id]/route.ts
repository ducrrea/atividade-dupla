import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import {
  calculateOrderTotals,
  isValidOrderStatus,
  isValidStatusTransition,
} from "@/lib/orderUtils";
import { MenuItem } from "@/models/MenuItem";
import { Order } from "@/models/Order";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: RouteContext) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  try {
    await connectDB();
    const order = await Order.findById(id).lean();
    if (!order) {
      return NextResponse.json(
        { error: "Pedido não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ order }, { status: 200 });
  } catch (error) {
    console.error("Erro ao buscar pedido:", error);
    return NextResponse.json(
      { error: "Erro ao buscar pedido." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  try {
    await connectDB();
    const order = await Order.findById(id);

    if (!order) {
      return NextResponse.json(
        { error: "Pedido não encontrado." },
        { status: 404 }
      );
    }

    const body = await req.json();

    // Ação 1: Fechar a conta do pedido (bônus)
    if (body?.action === "fechar_conta") {
      if (!hasRole(user, ["garcom", "gerente"])) {
        return NextResponse.json(
          { error: "Apenas garçons e gerentes podem fechar a conta." },
          { status: 403 }
        );
      }
      if (order.contaFechada) {
        return NextResponse.json(
          { error: "A conta deste pedido já foi fechada." },
          { status: 400 }
        );
      }

      const incluirTaxa = Boolean(body?.incluirTaxaServico);
      const totals = calculateOrderTotals(order.itens, incluirTaxa);

      order.subtotal = totals.subtotal;
      order.taxaServico = totals.taxaServico;
      order.valorTotal = totals.valorTotal;
      order.contaFechada = true;
      order.fechadaEm = new Date();

      await order.save();
      return NextResponse.json({ order }, { status: 200 });
    }

    // Ação 2: Adicionar novos itens ao pedido em aberto
    if (Array.isArray(body?.addItems) && body.addItems.length > 0) {
      if (!hasRole(user, ["garcom", "gerente"])) {
        return NextResponse.json(
          { error: "Apenas garçons e gerentes podem adicionar itens." },
          { status: 403 }
        );
      }
      if (order.contaFechada) {
        return NextResponse.json(
          { error: "Não é possível adicionar itens a uma conta já fechada." },
          { status: 400 }
        );
      }

      for (const raw of body.addItems) {
        if (!mongoose.Types.ObjectId.isValid(raw?.menuItemId)) {
          return NextResponse.json(
            { error: "ID de item inválido." },
            { status: 400 }
          );
        }
        const menuDoc = await MenuItem.findById(raw.menuItemId).lean();
        if (!menuDoc || !menuDoc.disponivel) {
          return NextResponse.json(
            { error: "Item indisponível ou não encontrado." },
            { status: 400 }
          );
        }
        const qtd = Number(raw.quantidade);
        if (!Number.isInteger(qtd) || qtd < 1) {
          return NextResponse.json(
            { error: "Quantidade inválida." },
            { status: 400 }
          );
        }
        const obs =
          typeof raw.observacao === "string" ? raw.observacao.trim() : "";

        const existingIndex = order.itens.findIndex(
          (i) =>
            i.menuItemId.toString() === menuDoc._id.toString() &&
            (i.observacao || "") === obs
        );

        if (existingIndex >= 0) {
          order.itens[existingIndex].quantidade += qtd;
        } else {
          order.itens.push({
            menuItemId: menuDoc._id as mongoose.Types.ObjectId,
            nome: menuDoc.nome,
            precoUnitario: menuDoc.preco,
            quantidade: qtd,
            observacao: obs,
          });
        }
      }

      const totals = calculateOrderTotals(order.itens, order.taxaServico > 0);
      order.subtotal = totals.subtotal;
      order.taxaServico = totals.taxaServico;
      order.valorTotal = totals.valorTotal;
    }

    // Ação 3: Atualizar status do pedido
    if (body?.status !== undefined) {
      if (!isValidOrderStatus(body.status)) {
        return NextResponse.json(
          { error: "Status inválido. Use Recebido, Em Preparo ou Entregue." },
          { status: 400 }
        );
      }

      if (!isValidStatusTransition(order.status, body.status)) {
        return NextResponse.json(
          {
            error: `Transição de "${order.status}" para "${body.status}" não permitida.`,
          },
          { status: 400 }
        );
      }

      if (body.status === "Em Preparo" && !order.preparoEm) {
        order.preparoEm = new Date();
      }
      if (body.status === "Entregue" && !order.entregueEm) {
        if (!order.preparoEm) order.preparoEm = new Date();
        order.entregueEm = new Date();
      }
      order.status = body.status;
    }

    if (typeof body?.observacaoGeral === "string") {
      order.observacaoGeral = body.observacaoGeral.trim();
    }

    await order.save();
    return NextResponse.json({ order }, { status: 200 });
  } catch (error) {
    console.error("Erro ao atualizar pedido:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar pedido." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  try {
    await connectDB();
    const order = await Order.findById(id);
    if (!order) {
      return NextResponse.json(
        { error: "Pedido não encontrado." },
        { status: 404 }
      );
    }

    const canDelete =
      user.role === "gerente" ||
      (user.role === "garcom" &&
        order.status === "Recebido" &&
        !order.contaFechada);

    if (!canDelete) {
      return NextResponse.json(
        { error: "Sem permissão para cancelar este pedido." },
        { status: 403 }
      );
    }

    await Order.findByIdAndDelete(id);
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Erro ao cancelar pedido:", error);
    return NextResponse.json(
      { error: "Erro ao cancelar pedido." },
      { status: 500 }
    );
  }
}

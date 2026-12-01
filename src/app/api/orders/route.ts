import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { calculateOrderTotals, isValidOrderStatus } from "@/lib/orderUtils";
import { MenuItem } from "@/models/MenuItem";
import { getNextOrderNumber, IOrderItem, Order } from "@/models/Order";

interface RawOrderItemInput {
  menuItemId?: string;
  quantidade?: number;
  observacao?: string;
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status");
    const mesaParam = searchParams.get("mesa");
    const contaFechadaParam = searchParams.get("contaFechada");
    const sortParam = searchParams.get("sort");

    const filter: Record<string, unknown> = {};

    if (statusParam) {
      const statuses = statusParam.split(",").filter(isValidOrderStatus);
      if (statuses.length === 1) {
        filter.status = statuses[0];
      } else if (statuses.length > 1) {
        filter.status = { $in: statuses };
      }
    }

    if (mesaParam) {
      const mesaNum = Number(mesaParam);
      if (Number.isInteger(mesaNum) && mesaNum > 0) {
        filter.mesa = mesaNum;
      }
    }

    if (contaFechadaParam === "true") {
      filter.contaFechada = true;
    } else if (contaFechadaParam === "false") {
      filter.contaFechada = false;
    }

    // Por padrão: fila da cozinha usa ordem de chegada (ascendente); visão geral usa mais recentes primeiro
    const sortOrder = sortParam === "asc" ? 1 : -1;

    const orders = await Order.find(filter)
      .sort({ recebidoEm: sortOrder, createdAt: sortOrder })
      .lean();

    return NextResponse.json({ orders }, { status: 200 });
  } catch (error) {
    console.error("Erro ao listar pedidos:", error);
    return NextResponse.json(
      { error: "Erro ao buscar pedidos." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!hasRole(user, ["garcom", "gerente"])) {
    return NextResponse.json(
      { error: "Apenas garçons e gerentes podem criar pedidos." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const mesa = Number(body?.mesa);
    const observacaoGeral =
      typeof body?.observacaoGeral === "string"
        ? body.observacaoGeral.trim()
        : "";
    const rawItems: RawOrderItemInput[] = Array.isArray(body?.itens)
      ? body.itens
      : [];

    if (!Number.isInteger(mesa) || mesa < 1 || mesa > 99) {
      return NextResponse.json(
        { error: "Informe um número de mesa válido (1 a 99)." },
        { status: 400 }
      );
    }

    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "Adicione ao menos 1 item ao pedido." },
        { status: 400 }
      );
    }

    await connectDB();

    const itemIds = rawItems
      .map((i) => i.menuItemId)
      .filter((id): id is string => typeof id === "string" && mongoose.Types.ObjectId.isValid(id));

    if (itemIds.length !== rawItems.length) {
      return NextResponse.json(
        { error: "Um ou mais itens do pedido possuem ID inválido." },
        { status: 400 }
      );
    }

    const dbMenuItems = await MenuItem.find({
      _id: { $in: itemIds },
    }).lean();

    const menuMap = new Map(
      dbMenuItems.map((m) => [m._id.toString(), m])
    );

    const validatedItems: IOrderItem[] = [];
    for (const raw of rawItems) {
      const menuDoc = menuMap.get(raw.menuItemId!);
      if (!menuDoc) {
        return NextResponse.json(
          { error: "Item do cardápio não encontrado." },
          { status: 404 }
        );
      }
      if (!menuDoc.disponivel) {
        return NextResponse.json(
          { error: `O item "${menuDoc.nome}" está indisponível no momento.` },
          { status: 400 }
        );
      }
      const quantidade = Number(raw.quantidade);
      if (!Number.isInteger(quantidade) || quantidade < 1) {
        return NextResponse.json(
          { error: `Quantidade inválida para "${menuDoc.nome}".` },
          { status: 400 }
        );
      }

      validatedItems.push({
        menuItemId: menuDoc._id as mongoose.Types.ObjectId,
        nome: menuDoc.nome,
        precoUnitario: menuDoc.preco,
        quantidade,
        observacao:
          typeof raw.observacao === "string" ? raw.observacao.trim() : "",
      });
    }

    const totals = calculateOrderTotals(validatedItems, false);
    const numeroPedido = await getNextOrderNumber();

    const created = await Order.create({
      numeroPedido,
      mesa,
      garcomId: new mongoose.Types.ObjectId(user.id),
      garcomNome: user.nome,
      itens: validatedItems,
      observacaoGeral,
      status: "Recebido",
      subtotal: totals.subtotal,
      taxaServico: totals.taxaServico,
      valorTotal: totals.valorTotal,
      contaFechada: false,
      recebidoEm: new Date(),
    });

    return NextResponse.json({ order: created }, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar pedido:", error);
    return NextResponse.json(
      { error: "Erro ao registrar pedido." },
      { status: 500 }
    );
  }
}

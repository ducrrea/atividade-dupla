import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { isValidMenuCategory } from "@/lib/orderUtils";
import { MenuItem } from "@/models/MenuItem";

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
    const item = await MenuItem.findById(id).lean();
    if (!item) {
      return NextResponse.json(
        { error: "Item do cardápio não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    console.error("Erro ao buscar item:", error);
    return NextResponse.json(
      { error: "Erro ao buscar item do cardápio." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!hasRole(user, ["gerente"])) {
    return NextResponse.json(
      { error: "Apenas o gerente pode editar o cardápio." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  try {
    const body = await req.json();
    const updates: Record<string, unknown> = {};

    if (body?.nome !== undefined) {
      const nome = String(body.nome).trim();
      if (nome.length < 2) {
        return NextResponse.json(
          { error: "Nome deve ter ao menos 2 caracteres." },
          { status: 400 }
        );
      }
      updates.nome = nome;
    }

    if (body?.preco !== undefined) {
      const preco = Number(body.preco);
      if (!Number.isFinite(preco) || preco <= 0) {
        return NextResponse.json(
          { error: "Preço deve ser maior que zero." },
          { status: 400 }
        );
      }
      updates.preco = Math.round(preco * 100) / 100;
    }

    if (body?.categoria !== undefined) {
      if (!isValidMenuCategory(body.categoria)) {
        return NextResponse.json(
          { error: "Categoria inválida." },
          { status: 400 }
        );
      }
      updates.categoria = body.categoria;
    }

    if (body?.descricao !== undefined) {
      updates.descricao = String(body.descricao).trim();
    }

    if (body?.disponivel !== undefined) {
      updates.disponivel = Boolean(body.disponivel);
    }

    await connectDB();
    const item = await MenuItem.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).lean();

    if (!item) {
      return NextResponse.json(
        { error: "Item do cardápio não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    console.error("Erro ao atualizar item:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar item do cardápio." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!hasRole(user, ["gerente"])) {
    return NextResponse.json(
      { error: "Apenas o gerente pode remover itens do cardápio." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  try {
    await connectDB();
    const deleted = await MenuItem.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json(
        { error: "Item do cardápio não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Erro ao remover item:", error);
    return NextResponse.json(
      { error: "Erro ao remover item do cardápio." },
      { status: 500 }
    );
  }
}

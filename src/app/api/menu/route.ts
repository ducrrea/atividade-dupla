import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { isValidMenuCategory } from "@/lib/orderUtils";
import { MenuItem } from "@/models/MenuItem";

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const categoria = searchParams.get("categoria");
    const disponivelParam = searchParams.get("disponivel");
    const queryText = searchParams.get("q")?.trim();

    const filter: Record<string, unknown> = {};

    if (categoria && categoria !== "Todas" && isValidMenuCategory(categoria)) {
      filter.categoria = categoria;
    }

    if (disponivelParam === "true") {
      filter.disponivel = true;
    } else if (disponivelParam === "false") {
      filter.disponivel = false;
    }

    if (queryText) {
      filter.nome = { $regex: queryText, $options: "i" };
    }

    const items = await MenuItem.find(filter)
      .sort({ categoria: 1, nome: 1 })
      .lean();

    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    console.error("Erro ao listar cardápio:", error);
    return NextResponse.json(
      { error: "Erro ao buscar itens do cardápio." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!hasRole(user, ["gerente"])) {
    return NextResponse.json(
      { error: "Apenas o gerente pode cadastrar itens no cardápio." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const nome = typeof body?.nome === "string" ? body.nome.trim() : "";
    const preco = Number(body?.preco);
    const categoria = body?.categoria;
    const descricao =
      typeof body?.descricao === "string" ? body.descricao.trim() : "";
    const disponivel =
      typeof body?.disponivel === "boolean" ? body.disponivel : true;

    if (!nome || nome.length < 2) {
      return NextResponse.json(
        { error: "O nome do item deve ter ao menos 2 caracteres." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(preco) || preco <= 0) {
      return NextResponse.json(
        { error: "Informe um preço válido maior que zero." },
        { status: 400 }
      );
    }

    if (!isValidMenuCategory(categoria)) {
      return NextResponse.json(
        { error: "Categoria inválida." },
        { status: 400 }
      );
    }

    await connectDB();

    const item = await MenuItem.create({
      nome,
      preco: Math.round(preco * 100) / 100,
      categoria,
      descricao,
      disponivel,
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar item do cardápio:", error);
    return NextResponse.json(
      { error: "Erro ao criar item do cardápio." },
      { status: 500 }
    );
  }
}

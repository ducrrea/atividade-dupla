import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!hasRole(user, ["gerente"])) {
    return NextResponse.json(
      { error: "Apenas o gerente pode listar colaboradores." },
      { status: 403 }
    );
  }

  try {
    await connectDB();
    const users = await User.find()
      .select("-senhaHash")
      .sort({ createdAt: 1 })
      .lean();
    return NextResponse.json({ users }, { status: 200 });
  } catch (error) {
    console.error("Erro ao listar usuários:", error);
    return NextResponse.json(
      { error: "Erro ao buscar usuários." },
      { status: 500 }
    );
  }
}

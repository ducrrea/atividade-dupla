import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { USER_ROLES, UserRole } from "@/types";

export async function POST(req: NextRequest) {
  try {
    await connectDB();

    const totalUsers = await User.countDocuments();
    const currentUser = await getSessionUser(req);

    // Após o primeiro usuário, apenas o gerente pode cadastrar novos colaboradores
    if (totalUsers > 0 && currentUser?.role !== "gerente") {
      return NextResponse.json(
        { error: "Apenas o gerente pode cadastrar novos usuários." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const nome = typeof body?.nome === "string" ? body.nome.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const senha = typeof body?.senha === "string" ? body.senha : "";
    const roleInput = typeof body?.role === "string" ? body.role : "garcom";

    if (!nome || nome.length < 2) {
      return NextResponse.json(
        { error: "Nome deve ter pelo menos 2 caracteres." },
        { status: 400 }
      );
    }

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Informe um e-mail válido." },
        { status: 400 }
      );
    }

    if (!senha || senha.length < 6) {
      return NextResponse.json(
        { error: "A senha deve ter no mínimo 6 caracteres." },
        { status: 400 }
      );
    }

    if (!(USER_ROLES as readonly string[]).includes(roleInput)) {
      return NextResponse.json(
        { error: "Perfil de usuário inválido." },
        { status: 400 }
      );
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { error: "Já existe um usuário cadastrado com este e-mail." },
        { status: 409 }
      );
    }

    const role: UserRole = totalUsers === 0 ? "gerente" : (roleInput as UserRole);
    const senhaHash = await hashPassword(senha);

    const created = await User.create({
      nome,
      email,
      senhaHash,
      role,
      ativo: true,
    });

    return NextResponse.json(
      {
        user: {
          id: created._id.toString(),
          nome: created.nome,
          email: created.email,
          role: created.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao cadastrar usuário:", error);
    return NextResponse.json(
      { error: "Erro interno ao cadastrar usuário." },
      { status: 500 }
    );
  }
}

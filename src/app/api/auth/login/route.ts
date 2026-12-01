import { NextRequest, NextResponse } from "next/server";
import {
  attachAuthCookie,
  signAuthToken,
  verifyPassword,
} from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { SessionUser } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const senha = typeof body?.senha === "string" ? body.senha : "";

    if (!email || !senha) {
      return NextResponse.json(
        { error: "E-mail e senha são obrigatórios." },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findOne({ email });

    if (!user || !user.ativo) {
      return NextResponse.json(
        { error: "Credenciais inválidas." },
        { status: 401 }
      );
    }

    const validPassword = await verifyPassword(senha, user.senhaHash);
    if (!validPassword) {
      return NextResponse.json(
        { error: "Credenciais inválidas." },
        { status: 401 }
      );
    }

    const sessionUser: SessionUser = {
      id: user._id.toString(),
      nome: user.nome,
      email: user.email,
      role: user.role,
    };

    const token = await signAuthToken(sessionUser);
    const res = NextResponse.json({ user: sessionUser }, { status: 200 });
    attachAuthCookie(res, token);
    return res;
  } catch (error) {
    console.error("Erro no login:", error);
    return NextResponse.json(
      { error: "Erro ao autenticar. Verifique a conexão com o banco de dados." },
      { status: 500 }
    );
  }
}

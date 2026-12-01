import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { runDatabaseSeed } from "@/lib/seedData";
import { User } from "@/models/User";

export async function POST(req: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const forceReset = searchParams.get("reset") === "true";

    if (forceReset) {
      const userCount = await User.countDocuments();
      if (userCount > 0) {
        const currentUser = await getSessionUser(req);
        if (currentUser?.role !== "gerente") {
          return NextResponse.json(
            { error: "Apenas o gerente pode resetar a base de dados." },
            { status: 403 }
          );
        }
      }
    }

    const result = await runDatabaseSeed(forceReset);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Erro ao executar seed:", error);
    return NextResponse.json(
      {
        error:
          "Não foi possível conectar ao MongoDB para popular os dados iniciais. Verifique se o MongoDB está rodando e confira MONGODB_URI.",
      },
      { status: 500 }
    );
  }
}

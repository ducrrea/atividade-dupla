import { redirect } from "next/navigation";
import { DashboardLayout } from "@/components/DashboardLayout";
import { ManagerDashboard } from "@/components/ManagerDashboard";
import { getSessionUser } from "@/lib/auth";

export default async function ManagerPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <DashboardLayout
      user={user}
      eyebrow="Visão do negócio"
      title="Painel do gerente"
      description="Acompanhe o movimento da casa e mantenha o cardápio atualizado."
    >
      <ManagerDashboard />
    </DashboardLayout>
  );
}

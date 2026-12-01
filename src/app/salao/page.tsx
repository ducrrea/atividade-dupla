import { redirect } from "next/navigation";
import { DashboardLayout } from "@/components/DashboardLayout";
import { SalonDashboard } from "@/components/SalonDashboard";
import { getSessionUser } from "@/lib/auth";

export default async function SalonPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <DashboardLayout
      user={user}
      eyebrow="Atendimento"
      title="Salão & pedidos"
      description="Registre pedidos com clareza e acompanhe as contas das mesas."
    >
      <SalonDashboard />
    </DashboardLayout>
  );
}

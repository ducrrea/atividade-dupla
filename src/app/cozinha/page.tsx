import { redirect } from "next/navigation";
import { DashboardLayout } from "@/components/DashboardLayout";
import { KitchenDashboard } from "@/components/KitchenDashboard";
import { getSessionUser } from "@/lib/auth";

export default async function KitchenPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <DashboardLayout
      user={user}
      eyebrow="Produção"
      title="Fila da cozinha"
      description="Pedidos organizados por ordem de chegada, com observações sempre à mão."
    >
      <KitchenDashboard />
    </DashboardLayout>
  );
}

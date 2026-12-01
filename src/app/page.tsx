import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDefaultRouteForRole } from "@/middleware";

export default async function HomePage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  redirect(getDefaultRouteForRole(user.role));
}

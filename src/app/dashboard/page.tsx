import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { isUserRole } from "@/types/auth";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user || !isUserRole(session.user.role)) {
    redirect("/login");
  }

  redirect(`/dashboard/${session.user.role}`);
}

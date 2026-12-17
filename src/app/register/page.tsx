import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import RoleAuthFlow from "@/components/auth/RoleAuthFlow";
import { authOptions } from "@/lib/auth";
import { isUserRole } from "@/types/auth";

export default async function RegisterPage() {
  const session = await getServerSession(authOptions);
  if (session?.user && isUserRole(session.user.role)) {
    redirect(`/dashboard/${session.user.role}`);
  }

  return <RoleAuthFlow initialTab="register" />;
}

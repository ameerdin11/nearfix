import { getServerSession } from "next-auth";
import { apiError } from "@/lib/api-response";
import { authOptions } from "@/lib/auth";

export async function requireAdminUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return {
      response: apiError("UNAUTHENTICATED", "Sign in to continue.", 401),
    };
  }

  if (session.user.role !== "admin") {
    return {
      response: apiError("FORBIDDEN", "An admin account is required.", 403),
    };
  }

  return { userId: session.user.id };
}

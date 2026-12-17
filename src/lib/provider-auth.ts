import { getServerSession } from "next-auth";
import { apiError } from "@/lib/api-response";
import { authOptions } from "@/lib/auth";
import { isUserRole } from "@/types/auth";

export async function requireProviderUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.id || !isUserRole(session.user.role)) {
    return {
      response: apiError("UNAUTHENTICATED", "Sign in to continue.", 401),
    };
  }

  if (session.user.role !== "provider") {
    return {
      response: apiError(
        "FORBIDDEN",
        "A provider account is required for this action.",
        403,
      ),
    };
  }

  return { userId: session.user.id };
}

import { getServerSession } from "next-auth";
import { apiError } from "@/lib/api-response";
import { authOptions } from "@/lib/auth";
import { isUserRole } from "@/types/auth";

export async function requireBookingUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !session.user.id || !isUserRole(session.user.role)) {
    return {
      response: apiError("UNAUTHENTICATED", "Sign in to continue.", 401),
    };
  }

  if (session.user.role !== "customer" && session.user.role !== "provider") {
    return {
      response: apiError(
        "FORBIDDEN",
        "A customer or provider account is required for bookings.",
        403,
      ),
    };
  }

  return { userId: session.user.id, role: session.user.role };
}

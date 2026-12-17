import { apiError, apiSuccess } from "@/lib/api-response";
import { authenticateCredentials } from "@/services/auth.service";
import { roleLoginSchema } from "@/validators/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  const parsed = roleLoginSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      "Check your email and password and try again.",
      400,
      parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  try {
    const user = await authenticateCredentials(parsed.data);
    if (!user) {
      return apiError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }

    if (user.role !== parsed.data.role) {
      if (user.role === "customer" || user.role === "provider") {
        const accountRole = user.role === "provider" ? "Provider" : "Customer";
        return apiError(
          "ROLE_MISMATCH",
          `This account is registered as a ${accountRole}. Please choose the ${accountRole} card.`,
          403,
        );
      }

      return apiError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }

    return apiSuccess({ valid: true });
  } catch (error) {
    console.error("Credential role verification failed.", error);
    return apiError(
      "AUTHENTICATION_FAILED",
      "Unable to sign in right now. Please try again.",
      500,
    );
  }
}

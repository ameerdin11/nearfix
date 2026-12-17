import { apiError, apiSuccess } from "@/lib/api-response";
import { authenticateCredentials } from "@/services/auth.service";
import { loginSchema } from "@/validators/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      "Enter a valid email and password.",
      400,
      parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  try {
    const user = await authenticateCredentials(parsed.data);
    if (!user || user.role !== "admin") {
      return apiError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }

    return apiSuccess({ valid: true });
  } catch (error) {
    console.error("Admin credential verification failed.", error);
    return apiError(
      "AUTHENTICATION_FAILED",
      "Unable to sign in right now. Please try again.",
      500,
    );
  }
}

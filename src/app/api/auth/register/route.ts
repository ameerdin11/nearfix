import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { AuthServiceError, registerUser } from "@/services/auth.service";
import { registerSchema } from "@/validators/auth";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      "Check the registration details and try again.",
      400,
      parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  try {
    const user = await registerUser(parsed.data);
    return NextResponse.json({ data: { user }, error: null }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return apiError(error.code, error.message, error.statusCode);
    }

    console.error("Registration failed.", error);
    return apiError(
      "REGISTRATION_FAILED",
      "Registration could not be completed. Please try again.",
      500,
    );
  }
}

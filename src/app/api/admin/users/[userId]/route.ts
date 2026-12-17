import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAdminUser } from "@/lib/admin-auth";
import { AdminServiceError, setUserStatus } from "@/services/admin.service";
import { userStatusSchema } from "@/validators/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ userId: string }> },
) {
  const auth = await requireAdminUser();
  if ("response" in auth) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }
  const parsed = userStatusSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Choose a valid account status.", 400);
  }

  try {
    const { userId } = await context.params;
    return apiSuccess(await setUserStatus(auth.userId, userId, parsed.data.status));
  } catch (error) {
    if (error instanceof AdminServiceError) {
      return apiError(error.code, error.message, error.statusCode);
    }
    console.error("User status update failed.", error);
    return apiError("USER_STATUS_FAILED", "Could not update the account status.", 500);
  }
}

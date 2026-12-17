import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAdminUser } from "@/lib/admin-auth";
import { AdminServiceError, setProviderVerification } from "@/services/admin.service";
import { providerVerificationSchema } from "@/validators/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ providerId: string }> },
) {
  const auth = await requireAdminUser();
  if ("response" in auth) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }
  const parsed = providerVerificationSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Choose a valid verification state.", 400);
  }

  try {
    const { providerId } = await context.params;
    return apiSuccess(await setProviderVerification(providerId, parsed.data.isVerified));
  } catch (error) {
    if (error instanceof AdminServiceError) {
      return apiError(error.code, error.message, error.statusCode);
    }
    console.error("Provider verification failed.", error);
    return apiError("PROVIDER_VERIFICATION_FAILED", "Could not update provider verification.", 500);
  }
}

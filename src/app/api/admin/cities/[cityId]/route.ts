import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAdminUser } from "@/lib/admin-auth";
import { AdminServiceError, upsertCity } from "@/services/admin.service";
import { cityUpdateSchema } from "@/validators/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ cityId: string }> },
) {
  const auth = await requireAdminUser();
  if ("response" in auth) return auth.response;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }
  const parsed = cityUpdateSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return apiError("VALIDATION_ERROR", "Provide at least one city field.", 400);
  }
  try {
    const { cityId } = await context.params;
    return apiSuccess(await upsertCity(cityId, parsed.data));
  } catch (error) {
    if (error instanceof AdminServiceError) return apiError(error.code, error.message, error.statusCode);
    if (typeof error === "object" && error && "code" in error && error.code === 11000) {
      return apiError("CITY_EXISTS", "A city with this slug already exists.", 409);
    }
    console.error("City update failed.", error);
    return apiError("CITY_UPDATE_FAILED", "Could not update the city.", 500);
  }
}

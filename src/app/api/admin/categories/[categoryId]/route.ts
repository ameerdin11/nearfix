import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAdminUser } from "@/lib/admin-auth";
import { AdminServiceError, upsertCategory } from "@/services/admin.service";
import { categoryUpdateSchema } from "@/validators/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ categoryId: string }> },
) {
  const auth = await requireAdminUser();
  if ("response" in auth) return auth.response;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }
  const parsed = categoryUpdateSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return apiError("VALIDATION_ERROR", "Provide at least one category field.", 400);
  }
  try {
    const { categoryId } = await context.params;
    return apiSuccess(await upsertCategory(categoryId, parsed.data));
  } catch (error) {
    if (error instanceof AdminServiceError) return apiError(error.code, error.message, error.statusCode);
    if (typeof error === "object" && error && "code" in error && error.code === 11000) {
      return apiError("CATEGORY_EXISTS", "A category with this slug already exists.", 409);
    }
    console.error("Category update failed.", error);
    return apiError("CATEGORY_UPDATE_FAILED", "Could not update the category.", 500);
  }
}

import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAdminUser } from "@/lib/admin-auth";
import { AdminServiceError, upsertCategory } from "@/services/admin.service";
import { categorySchema } from "@/validators/admin";

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if ("response" in auth) return auth.response;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Check the category details.", 400, parsed.error.issues);
  }
  try {
    return apiSuccess(await upsertCategory(null, parsed.data), 201);
  } catch (error) {
    if (error instanceof AdminServiceError) return apiError(error.code, error.message, error.statusCode);
    if (typeof error === "object" && error && "code" in error && error.code === 11000) {
      return apiError("CATEGORY_EXISTS", "A category with this slug already exists.", 409);
    }
    console.error("Category creation failed.", error);
    return apiError("CATEGORY_CREATE_FAILED", "Could not create the category.", 500);
  }
}

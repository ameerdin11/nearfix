import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAdminUser } from "@/lib/admin-auth";
import { AdminServiceError, getAdminOverview } from "@/services/admin.service";

export async function GET() {
  const auth = await requireAdminUser();
  if ("response" in auth) {
    return auth.response;
  }

  try {
    return apiSuccess(await getAdminOverview());
  } catch (error) {
    if (error instanceof AdminServiceError) {
      return apiError(error.code, error.message, error.statusCode);
    }
    console.error("Admin overview failed.", error);
    return apiError("ADMIN_OVERVIEW_FAILED", "Could not load admin data.", 500);
  }
}

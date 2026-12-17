import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAdminUser } from "@/lib/admin-auth";
import { AdminServiceError, deleteReview } from "@/services/admin.service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ reviewId: string }> },
) {
  const auth = await requireAdminUser();
  if ("response" in auth) return auth.response;

  try {
    const { reviewId } = await context.params;
    return apiSuccess(await deleteReview(reviewId));
  } catch (error) {
    if (error instanceof AdminServiceError) {
      return apiError(error.code, error.message, error.statusCode);
    }
    console.error("Review deletion failed.", error);
    return apiError("REVIEW_DELETE_FAILED", "Could not delete the review.", 500);
  }
}

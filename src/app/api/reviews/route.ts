import { apiError, apiSuccess } from "@/lib/api-response";
import { requireBookingUser } from "@/lib/booking-auth";
import {
  createReview,
  ReviewServiceError,
} from "@/services/review.service";
import { createReviewSchema } from "@/validators/review";

function reviewErrorResponse(error: unknown) {
  if (error instanceof ReviewServiceError) {
    return apiError(error.code, error.message, error.statusCode);
  }

  console.error("Review submission failed.", error);
  return apiError("REVIEW_SUBMISSION_FAILED", "The review could not be submitted.", 500);
}

export async function POST(request: Request) {
  const auth = await requireBookingUser();
  if ("response" in auth) {
    return auth.response;
  }
  if (auth.role !== "customer") {
    return apiError("FORBIDDEN", "Only customers can submit reviews.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      "Check the review details and try again.",
      400,
      parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  try {
    return apiSuccess(await createReview(auth.userId, parsed.data), 201);
  } catch (error) {
    return reviewErrorResponse(error);
  }
}

import { apiError, apiSuccess } from "@/lib/api-response";
import { requireBookingUser } from "@/lib/booking-auth";
import {
  BookingServiceError,
  updateBookingStatus,
} from "@/services/booking.service";
import { updateBookingStatusSchema } from "@/validators/booking";

function bookingErrorResponse(error: unknown) {
  if (error instanceof BookingServiceError) {
    return apiError(error.code, error.message, error.statusCode);
  }

  console.error("Booking status update failed.", error);
  return apiError(
    "BOOKING_UPDATE_FAILED",
    "The booking status could not be updated.",
    500,
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ bookingId: string }> },
) {
  const auth = await requireBookingUser();
  if ("response" in auth) {
    return auth.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  const parsed = updateBookingStatusSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      "Choose a valid booking status.",
      400,
      parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  try {
    const { bookingId } = await context.params;
    return apiSuccess(
      await updateBookingStatus(auth.userId, auth.role, bookingId, parsed.data.status),
    );
  } catch (error) {
    return bookingErrorResponse(error);
  }
}

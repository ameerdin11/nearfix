import { apiError, apiSuccess } from "@/lib/api-response";
import { requireBookingUser } from "@/lib/booking-auth";
import {
  BookingServiceError,
  createBooking,
  getBookingsForUser,
} from "@/services/booking.service";
import { createBookingSchema } from "@/validators/booking";

function bookingErrorResponse(error: unknown) {
  if (error instanceof BookingServiceError) {
    return apiError(error.code, error.message, error.statusCode);
  }

  console.error("Booking request failed.", error);
  return apiError("BOOKING_REQUEST_FAILED", "The booking request could not be completed.", 500);
}

export async function GET() {
  const auth = await requireBookingUser();
  if ("response" in auth) {
    return auth.response;
  }

  try {
    return apiSuccess(await getBookingsForUser(auth.userId, auth.role));
  } catch (error) {
    return bookingErrorResponse(error);
  }
}

export async function POST(request: Request) {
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

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      "Check the booking details and try again.",
      400,
      parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  try {
    return apiSuccess(await createBooking(auth.userId, parsed.data), 201);
  } catch (error) {
    return bookingErrorResponse(error);
  }
}

"use client";

import Link from "next/link";
import { useState } from "react";
import ReviewForm from "@/components/booking/ReviewForm";
import type {
  BookingSummary,
  BookingUserRole,
} from "@/services/booking.service";
import type { ReviewSummary } from "@/services/review.service";
import type { BookingStatus } from "@/validators/booking";

type ApiResult<T> = {
  data: T | null;
  error: { message: string } | null;
};

const statusStyles: Record<BookingStatus, string> = {
  pending: "bg-amber-50 text-amber-800",
  accepted: "bg-sky-50 text-sky-800",
  completed: "bg-emerald-50 text-emerald-800",
  rejected: "bg-red-50 text-red-800",
  cancelled: "bg-slate-100 text-slate-700",
};

function formatScheduledAt(value: string) {
  return new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function BookingDashboard({
  role,
  initialBookings,
}: {
  role: BookingUserRole;
  initialBookings: BookingSummary[];
}) {
  const [bookings, setBookings] = useState(initialBookings);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function updateStatus(bookingId: string, status: BookingStatus) {
    setUpdatingId(bookingId);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const payload = (await response.json()) as ApiResult<{
        id: string;
        status: BookingStatus;
      }>;

      if (!response.ok || !payload.data) {
        throw new Error(payload.error?.message ?? "Could not update this booking.");
      }

      setBookings((current) =>
        current.map((booking) =>
          booking.id === payload.data?.id
            ? { ...booking, status: payload.data.status }
            : booking,
        ),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not update this booking.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function saveReview(bookingId: string, review: ReviewSummary) {
    setBookings((current) =>
      current.map((booking) =>
        booking.id === bookingId ? { ...booking, review } : booking,
      ),
    );
  }

  return (
    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-700">
            Bookings
          </p>
          <h2 className="mt-1 text-2xl font-bold">
            {role === "customer" ? "Your service requests" : "Customer requests"}
          </h2>
        </div>
        {role === "customer" && (
          <Link className="text-sm font-semibold text-orange-700 hover:underline" href="/search">
            Find another provider
          </Link>
        )}
      </div>

      {errorMessage && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {errorMessage}
        </p>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <h3 className="font-semibold">No bookings yet</h3>
          <p className="mt-2 text-sm text-slate-600">
            {role === "customer"
              ? "Send a request to a verified provider to get started."
              : "Customer requests will appear here."}
          </p>
          {role === "customer" && (
            <Link
              className="mt-4 inline-flex rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600"
              href="/search"
            >
              Browse providers
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <article
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              key={booking.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">
                    {role === "customer"
                      ? booking.provider.name
                      : `Request from ${booking.customerName}`}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {booking.provider.categoryName}
                    {role === "customer" &&
                      ` · Starting at PKR ${new Intl.NumberFormat("en-PK").format(booking.provider.price)}`}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyles[booking.status]}`}
                >
                  {booking.status}
                </span>
              </div>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-slate-700">Preferred time</dt>
                  <dd className="mt-0.5 text-slate-600">
                    {formatScheduledAt(booking.scheduledAt)}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Service address</dt>
                  <dd className="mt-0.5 text-slate-600">{booking.serviceAddress}</dd>
                </div>
              </dl>
              {booking.message && (
                <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
                  {booking.message}
                </p>
              )}

              {role === "customer" && booking.status === "completed" && (
                booking.review ? (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p className="text-sm font-semibold text-emerald-800">
                      Review submitted: {booking.review.rating} / 5
                    </p>
                    {booking.review.comment && (
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                        {booking.review.comment}
                      </p>
                    )}
                  </div>
                ) : (
                  <ReviewForm
                    bookingId={booking.id}
                    onCreated={(review) => saveReview(booking.id, review)}
                  />
                )
              )}

              {booking.status === "pending" && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {role === "customer" ? (
                    <button
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                      disabled={updatingId !== null}
                      onClick={() => void updateStatus(booking.id, "cancelled")}
                      type="button"
                    >
                      {updatingId === booking.id ? "Updating..." : "Cancel request"}
                    </button>
                  ) : (
                    <>
                      <button
                        className="rounded-xl bg-orange-500 px-3 py-2 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-60"
                        disabled={updatingId !== null}
                        onClick={() => void updateStatus(booking.id, "accepted")}
                        type="button"
                      >
                        {updatingId === booking.id ? "Updating..." : "Accept"}
                      </button>
                      <button
                        className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                        disabled={updatingId !== null}
                        onClick={() => void updateStatus(booking.id, "rejected")}
                        type="button"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              )}
              {role === "provider" && booking.status === "accepted" && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <button
                    className="rounded-xl bg-orange-500 px-3 py-2 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-60"
                    disabled={updatingId !== null}
                    onClick={() => void updateStatus(booking.id, "completed")}
                    type="button"
                  >
                    {updatingId === booking.id ? "Updating..." : "Mark completed"}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

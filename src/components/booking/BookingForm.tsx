"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import Brand from "@/components/Brand";
import {
  bookingFormSchema,
  type BookingFormValues,
} from "@/validators/booking";
import type { BookingProviderSummary } from "@/services/booking.service";

type ApiResult<T> = {
  data: T | null;
  error: { message: string } | null;
};

export default function BookingForm({
  provider,
}: {
  provider: BookingProviderSummary;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: { scheduledAt: "", serviceAddress: "", message: "" },
  });

  async function onSubmit(values: BookingFormValues) {
    setFormError(null);
    const scheduledAt = new Date(values.scheduledAt);
    if (!Number.isFinite(scheduledAt.getTime())) {
      setError("scheduledAt", { message: "Enter a valid date and time." });
      return;
    }

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerId: provider.id,
          scheduledAt: scheduledAt.toISOString(),
          serviceAddress: values.serviceAddress,
          message: values.message,
        }),
      });
      const payload = (await response.json()) as ApiResult<{ id: string }>;

      if (!response.ok || !payload.data) {
        throw new Error(payload.error?.message ?? "Could not send the booking request.");
      }

      router.replace("/dashboard/customer");
      router.refresh();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not send the booking request.",
      );
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Brand />
          <Link className="text-sm font-semibold text-orange-700 hover:underline" href="/search">
            Back to search
          </Link>
        </div>
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-700">
            Request a service
          </p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">Book {provider.name}</h1>
          <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-950">
            <p className="font-semibold">{provider.categoryName}</p>
            <p className="mt-1">
              Starting price: PKR {new Intl.NumberFormat("en-PK").format(provider.price)}
            </p>
            <p className="mt-2 text-emerald-900">
              Your request will stay pending until the provider responds.
            </p>
          </div>

          <form className="mt-6 space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="booking-scheduled-at">
                Preferred date and time
              </label>
              <input
                {...register("scheduledAt")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                id="booking-scheduled-at"
                type="datetime-local"
              />
              {errors.scheduledAt && (
                <p className="mt-1 text-sm text-red-700">{errors.scheduledAt.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="booking-address">
                Service address
              </label>
              <textarea
                {...register("serviceAddress")}
                className="min-h-24 w-full rounded-lg border border-slate-300 px-3 py-2.5"
                id="booking-address"
                maxLength={500}
                placeholder="House, street, area, and city"
                rows={3}
              />
              {errors.serviceAddress && (
                <p className="mt-1 text-sm text-red-700">{errors.serviceAddress.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="booking-message">
                What do you need? <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <textarea
                {...register("message")}
                className="min-h-24 w-full rounded-lg border border-slate-300 px-3 py-2.5"
                id="booking-message"
                maxLength={2000}
                placeholder="Share details that will help the provider prepare."
                rows={3}
              />
              {errors.message && (
                <p className="mt-1 text-sm text-red-700">{errors.message.message}</p>
              )}
            </div>

            {formError && (
              <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                {formError}
              </p>
            )}

            <button
              className="w-full rounded-xl bg-orange-500 px-4 py-3 font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Sending request..." : "Send booking request"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

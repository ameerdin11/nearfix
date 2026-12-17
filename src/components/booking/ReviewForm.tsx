"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { ReviewSummary } from "@/services/review.service";
import { reviewFormSchema, type ReviewFormValues } from "@/validators/review";

type ApiResult<T> = {
  data: T | null;
  error: { message: string } | null;
};

export default function ReviewForm({
  bookingId,
  onCreated,
}: {
  bookingId: string;
  onCreated: (review: ReviewSummary) => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: { rating: 5, comment: "" },
  });

  async function onSubmit(values: ReviewFormValues) {
    setFormError(null);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, bookingId }),
      });
      const payload = (await response.json()) as ApiResult<ReviewSummary>;

      if (!response.ok || !payload.data) {
        throw new Error(payload.error?.message ?? "Could not submit your review.");
      }

      onCreated(payload.data);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not submit your review.",
      );
    }
  }

  return (
    <form
      className="mt-4 space-y-3 border-t border-slate-100 pt-4"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <h4 className="font-semibold text-slate-900">Review this service</h4>
      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor={`review-rating-${bookingId}`}>
          Rating
        </label>
        <select
          {...register("rating", { valueAsNumber: true })}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2"
          id={`review-rating-${bookingId}`}
        >
          {[5, 4, 3, 2, 1].map((rating) => (
            <option key={rating} value={rating}>
              {rating} {rating === 1 ? "star" : "stars"}
            </option>
          ))}
        </select>
        {errors.rating && (
          <p className="mt-1 text-sm text-red-700">{errors.rating.message}</p>
        )}
      </div>
      <div>
        <label
          className="mb-1.5 block text-sm font-medium"
          htmlFor={`review-comment-${bookingId}`}
        >
          Comment <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <textarea
          {...register("comment")}
          className="min-h-20 w-full rounded-lg border border-slate-300 px-3 py-2.5"
          id={`review-comment-${bookingId}`}
          maxLength={2000}
          placeholder="Share how the service went."
          rows={3}
        />
        {errors.comment && (
          <p className="mt-1 text-sm text-red-700">{errors.comment.message}</p>
        )}
      </div>
      {formError && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {formError}
        </p>
      )}
      <button
        className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Submitting review..." : "Submit review"}
      </button>
    </form>
  );
}

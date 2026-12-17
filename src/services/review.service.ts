import "server-only";
import mongoose, { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import BookingModel from "@/models/Booking";
import ProviderModel from "@/models/Provider";
import ReviewModel from "@/models/Review";
import UserModel from "@/models/User";
import type { CreateReviewInput } from "@/validators/review";

export class ReviewServiceError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "ReviewServiceError";
  }
}

export type ReviewSummary = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
};

async function assertActiveCustomer(customerId: string) {
  await connectToDatabase();
  const customer = await UserModel.findById(customerId).select("role status").lean();
  if (!customer || customer.role !== "customer" || customer.status !== "active") {
    throw new ReviewServiceError(
      "An active customer account is required.",
      "ACTIVE_CUSTOMER_REQUIRED",
      403,
    );
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function createReview(
  customerId: string,
  input: CreateReviewInput,
): Promise<ReviewSummary> {
  await assertActiveCustomer(customerId);

  const session = await mongoose.startSession();
  let createdReview: ReviewSummary | null = null;

  try {
    await session.withTransaction(async () => {
      const booking = await BookingModel.findOne({
        _id: new Types.ObjectId(input.bookingId),
        customerId: new Types.ObjectId(customerId),
      })
        .select("providerId status")
        .session(session)
        .lean();

      if (!booking) {
        throw new ReviewServiceError(
          "Completed booking not found.",
          "BOOKING_NOT_FOUND",
          404,
        );
      }

      if (booking.status !== "completed") {
        throw new ReviewServiceError(
          "You can review a service after its booking is completed.",
          "BOOKING_NOT_COMPLETED",
          409,
        );
      }

      const existingReview = await ReviewModel.findOne({ bookingId: booking._id })
        .select("_id")
        .session(session)
        .lean();
      if (existingReview) {
        throw new ReviewServiceError(
          "This booking has already been reviewed.",
          "REVIEW_ALREADY_EXISTS",
          409,
        );
      }

      const [review] = await ReviewModel.create(
        [
          {
            bookingId: booking._id,
            customerId: new Types.ObjectId(customerId),
            providerId: booking.providerId,
            rating: input.rating,
            comment: input.comment,
          },
        ],
        { session },
      );

      const [stats] = await ReviewModel.aggregate<{
        ratingAvg: number;
        ratingCount: number;
      }>([
        { $match: { providerId: booking.providerId } },
        {
          $group: {
            _id: "$providerId",
            ratingAvg: { $avg: "$rating" },
            ratingCount: { $sum: 1 },
          },
        },
      ])
        .session(session)
        .exec();

      if (!stats) {
        throw new Error("Provider review statistics could not be calculated.");
      }

      const provider = await ProviderModel.findOneAndUpdate(
        { _id: booking.providerId },
        {
          $set: {
            ratingAvg: Math.round(stats.ratingAvg * 100) / 100,
            ratingCount: stats.ratingCount,
          },
        },
        { session, returnDocument: "after", runValidators: true },
      )
        .select("_id")
        .lean();

      if (!provider) {
        throw new ReviewServiceError(
          "The provider for this booking could not be found.",
          "PROVIDER_NOT_FOUND",
          404,
        );
      }

      createdReview = {
        id: review._id.toString(),
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt.toISOString(),
      };
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ReviewServiceError(
        "This booking has already been reviewed.",
        "REVIEW_ALREADY_EXISTS",
        409,
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }

  if (!createdReview) {
    throw new Error("Review submission completed without returning a review.");
  }

  return createdReview;
}

import "server-only";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import BookingModel from "@/models/Booking";
import CategoryModel from "@/models/Category";
import ProviderModel from "@/models/Provider";
import ReviewModel from "@/models/Review";
import UserModel from "@/models/User";
import type { BookingStatus, CreateBookingInput } from "@/validators/booking";

export type BookingUserRole = "customer" | "provider";

export class BookingServiceError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "BookingServiceError";
  }
}

export type BookingProviderSummary = {
  id: string;
  name: string;
  categoryName: string;
  price: number;
};

export type BookingSummary = {
  id: string;
  status: BookingStatus;
  scheduledAt: string;
  createdAt: string;
  serviceAddress: string;
  message: string;
  customerName: string;
  review: {
    id: string;
    rating: number;
    comment: string;
    createdAt: string;
  } | null;
  provider: BookingProviderSummary;
};

async function assertActiveUser(userId: string, role: BookingUserRole) {
  await connectToDatabase();
  const user = await UserModel.findById(userId).select("role status").lean();

  if (!user || user.role !== role || user.status !== "active") {
    throw new BookingServiceError(
      "An active account with the correct role is required.",
      "ACTIVE_ACCOUNT_REQUIRED",
      403,
    );
  }
}

export async function getBookingProviderSummary(
  providerId: string,
): Promise<BookingProviderSummary | null> {
  if (!Types.ObjectId.isValid(providerId)) {
    return null;
  }

  await connectToDatabase();
  const provider = await ProviderModel.findOne({
    _id: new Types.ObjectId(providerId),
    isVerified: true,
  })
    .select("userId categoryId price")
    .lean();

  if (!provider) {
    return null;
  }
  if (provider.categoryId === undefined || provider.price === undefined) {
    return null;
  }

  const [user, category] = await Promise.all([
    UserModel.findOne({ _id: provider.userId, status: "active" })
      .select("name")
      .lean(),
    CategoryModel.findOne({ _id: provider.categoryId, isActive: true })
      .select("name")
      .lean(),
  ]);

  if (!user || !category) {
    return null;
  }

  return {
    id: provider._id.toString(),
    name: user.name,
    categoryName: category.name,
    price: provider.price,
  };
}

export async function createBooking(
  customerId: string,
  input: CreateBookingInput,
) {
  await assertActiveUser(customerId, "customer");

  const provider = await ProviderModel.findOne({
    _id: new Types.ObjectId(input.providerId),
    isVerified: true,
  })
    .select("userId categoryId")
    .lean();

  if (!provider) {
    throw new BookingServiceError(
      "This provider is not available for booking.",
      "PROVIDER_UNAVAILABLE",
      404,
    );
  }
  if (provider.categoryId === undefined) {
    throw new BookingServiceError(
      "This provider is not available for booking.",
      "PROVIDER_UNAVAILABLE",
      404,
    );
  }

  if (provider.userId.toString() === customerId) {
    throw new BookingServiceError(
      "You cannot book your own service.",
      "SELF_BOOKING_NOT_ALLOWED",
      400,
    );
  }

  const [providerUser, category] = await Promise.all([
    UserModel.findOne({ _id: provider.userId, role: "provider", status: "active" })
      .select("_id")
      .lean(),
    CategoryModel.findOne({ _id: provider.categoryId, isActive: true })
      .select("_id")
      .lean(),
  ]);

  if (!providerUser || !category) {
    throw new BookingServiceError(
      "This provider is not available for booking.",
      "PROVIDER_UNAVAILABLE",
      404,
    );
  }

  const scheduledAt = new Date(input.scheduledAt);
  if (!Number.isFinite(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
    throw new BookingServiceError(
      "Choose a future date and time.",
      "INVALID_SCHEDULED_TIME",
      400,
    );
  }

  const booking = await BookingModel.create({
    customerId: new Types.ObjectId(customerId),
    providerId: provider._id,
    scheduledAt,
    message: input.message,
    serviceAddress: input.serviceAddress,
    status: "pending",
  });

  return { id: booking._id.toString(), status: booking.status };
}

export async function getBookingsForUser(
  userId: string,
  role: BookingUserRole,
): Promise<BookingSummary[]> {
  await assertActiveUser(userId, role);

  let filter: { customerId?: Types.ObjectId; providerId?: Types.ObjectId };
  if (role === "customer") {
    filter = { customerId: new Types.ObjectId(userId) };
  } else {
    const provider = await ProviderModel.findOne({ userId: new Types.ObjectId(userId) })
      .select("_id")
      .lean();
    if (!provider) {
      return [];
    }
    filter = { providerId: provider._id };
  }

  const bookings = await BookingModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  if (bookings.length === 0) {
    return [];
  }

  const reviews =
    role === "customer"
      ? await ReviewModel.find({
          bookingId: { $in: bookings.map((booking) => booking._id) },
          customerId: new Types.ObjectId(userId),
        })
          .select("bookingId rating comment createdAt")
          .lean()
      : [];
  const providerIds = [...new Set(bookings.map((booking) => booking.providerId.toString()))]
    .map((id) => new Types.ObjectId(id));
  const customerIds = [...new Set(bookings.map((booking) => booking.customerId.toString()))]
    .map((id) => new Types.ObjectId(id));

  const [providers, customers] = await Promise.all([
    ProviderModel.find({ _id: { $in: providerIds } })
      .select("userId categoryId price")
      .lean(),
    UserModel.find({ _id: { $in: customerIds } }).select("name").lean(),
  ]);
  const providerUserIds = providers.map((provider) => provider.userId);
  const categoryIds = providers
    .map((provider) => provider.categoryId)
    .filter((categoryId): categoryId is Types.ObjectId => categoryId !== undefined);
  const [providerUsers, categories] = await Promise.all([
    UserModel.find({ _id: { $in: providerUserIds } }).select("name").lean(),
    CategoryModel.find({ _id: { $in: categoryIds } }).select("name").lean(),
  ]);

  const providerMap = new Map(providers.map((provider) => [provider._id.toString(), provider]));
  const customerMap = new Map(customers.map((customer) => [customer._id.toString(), customer.name]));
  const providerUserMap = new Map(
    providerUsers.map((providerUser) => [providerUser._id.toString(), providerUser.name]),
  );
  const categoryMap = new Map(
    categories.map((category) => [category._id.toString(), category.name]),
  );
  const reviewMap = new Map(
    reviews.map((review) => [
      review.bookingId.toString(),
      {
        id: review._id.toString(),
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt.toISOString(),
      },
    ]),
  );

  return bookings.map((booking) => {
    const provider = providerMap.get(booking.providerId.toString());
    const customerName = customerMap.get(booking.customerId.toString());
    const providerName = provider
      ? providerUserMap.get(provider.userId.toString())
      : undefined;
    const categoryName = provider
      ? categoryMap.get(provider.categoryId?.toString() ?? "")
      : undefined;

    if (
      !provider ||
      provider.price === undefined ||
      !customerName ||
      !providerName ||
      !categoryName
    ) {
      throw new Error(`Related data is missing for booking ${booking._id.toString()}.`);
    }

    return {
      id: booking._id.toString(),
      status: booking.status,
      scheduledAt: booking.scheduledAt.toISOString(),
      createdAt: booking.createdAt.toISOString(),
      serviceAddress: booking.serviceAddress,
      message: booking.message,
      customerName,
      review: reviewMap.get(booking._id.toString()) ?? null,
      provider: {
        id: booking.providerId.toString(),
        name: providerName,
        categoryName,
        price: provider.price,
      },
    };
  });
}

export async function updateBookingStatus(
  userId: string,
  role: BookingUserRole,
  bookingId: string,
  nextStatus: BookingStatus,
) {
  await assertActiveUser(userId, role);

  if (!Types.ObjectId.isValid(bookingId)) {
    throw new BookingServiceError("Booking not found.", "BOOKING_NOT_FOUND", 404);
  }

  const booking = await BookingModel.findById(bookingId)
    .select("customerId providerId status")
    .lean();
  if (!booking) {
    throw new BookingServiceError("Booking not found.", "BOOKING_NOT_FOUND", 404);
  }

  let ownerFilter: { customerId?: Types.ObjectId; providerId?: Types.ObjectId };
  if (role === "customer") {
    if (booking.customerId.toString() !== userId) {
      throw new BookingServiceError("Booking not found.", "BOOKING_NOT_FOUND", 404);
    }
    ownerFilter = { customerId: new Types.ObjectId(userId) };
  } else {
    const provider = await ProviderModel.findOne({ userId: new Types.ObjectId(userId) })
      .select("_id")
      .lean();
    if (!provider || booking.providerId.toString() !== provider._id.toString()) {
      throw new BookingServiceError("Booking not found.", "BOOKING_NOT_FOUND", 404);
    }
    ownerFilter = { providerId: provider._id };
  }

  const canTransition =
    (role === "customer" &&
      booking.status === "pending" &&
      nextStatus === "cancelled") ||
    (role === "provider" &&
      booking.status === "pending" &&
      (nextStatus === "accepted" || nextStatus === "rejected")) ||
    (role === "provider" &&
      booking.status === "accepted" &&
      nextStatus === "completed");

  if (!canTransition) {
    throw new BookingServiceError(
      "This booking can no longer be changed to that status.",
      "INVALID_BOOKING_TRANSITION",
      409,
    );
  }

  const updatedBooking = await BookingModel.findOneAndUpdate(
    { _id: booking._id, ...ownerFilter, status: booking.status },
    { $set: { status: nextStatus } },
    { returnDocument: "after", runValidators: true },
  )
    .select("_id status")
    .lean();

  if (!updatedBooking) {
    throw new BookingServiceError(
      "The booking changed before your update was saved. Refresh and try again.",
      "BOOKING_UPDATE_CONFLICT",
      409,
    );
  }

  return {
    id: updatedBooking._id.toString(),
    status: updatedBooking.status,
  };
}

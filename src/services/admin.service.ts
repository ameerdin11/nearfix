import "server-only";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import CategoryModel from "@/models/Category";
import CityModel from "@/models/City";
import ProviderModel from "@/models/Provider";
import ReviewModel from "@/models/Review";
import UserModel from "@/models/User";

export class AdminServiceError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "AdminServiceError";
  }
}

export type AdminOverview = {
  providers: {
    id: string;
    name: string;
    email: string;
    categoryName: string;
    isVerified: boolean;
  }[];
  users: {
    id: string;
    name: string;
    email: string;
    role: "customer" | "provider" | "admin";
    status: "active" | "banned";
  }[];
  reviews: {
    id: string;
    bookingId: string;
    providerName: string;
    customerName: string;
    rating: number;
    comment: string;
    createdAt: string;
  }[];
  categories: {
    id: string;
    name: string;
    slug: string;
    description: string;
    isActive: boolean;
  }[];
  cities: {
    id: string;
    name: string;
    slug: string;
    province: string;
    isActive: boolean;
  }[];
};

export async function getAdminOverview(): Promise<AdminOverview> {
  await connectToDatabase();

  const [providerRecords, users, reviews, categories, cities] = await Promise.all([
    ProviderModel.find({}).sort({ createdAt: -1 }).limit(200).lean(),
    UserModel.find({}).sort({ createdAt: -1 }).limit(500).select("-passwordHash").lean(),
    ReviewModel.find({}).sort({ createdAt: -1 }).limit(200).lean(),
    CategoryModel.find({}).sort({ name: 1 }).lean(),
    CityModel.find({}).sort({ name: 1 }).lean(),
  ]);

  const providerUserIds = providerRecords.map((provider) => provider.userId);
  const categoryIds = providerRecords
    .map((provider) => provider.categoryId)
    .filter((categoryId): categoryId is Types.ObjectId => categoryId !== undefined);
  const providerUsers = await UserModel.find({ _id: { $in: providerUserIds } })
    .select("name email")
    .lean();
  const providerCategories = await CategoryModel.find({ _id: { $in: categoryIds } })
    .select("name")
    .lean();
  const providerUserMap = new Map(
    providerUsers.map((user) => [user._id.toString(), user]),
  );
  const categoryMap = new Map(
    providerCategories.map((category) => [category._id.toString(), category.name]),
  );

  const reviewProviderIds = reviews.map((review) => review.providerId);
  const reviewCustomerIds = reviews.map((review) => review.customerId);
  const [reviewProviders, reviewCustomers] = await Promise.all([
    ProviderModel.find({ _id: { $in: reviewProviderIds } }).select("userId").lean(),
    UserModel.find({ _id: { $in: reviewCustomerIds } }).select("name").lean(),
  ]);
  const reviewProviderUserIds = reviewProviders.map((provider) => provider.userId);
  const reviewProviderUsers = await UserModel.find({ _id: { $in: reviewProviderUserIds } })
    .select("name")
    .lean();
  const reviewProviderUserMap = new Map(
    reviewProviderUsers.map((user) => [user._id.toString(), user.name]),
  );
  const reviewProviderMap = new Map(
    reviewProviders.map((provider) => [
      provider._id.toString(),
      reviewProviderUserMap.get(provider.userId.toString()) ?? "Unknown provider",
    ]),
  );
  const reviewCustomerMap = new Map(
    reviewCustomers.map((customer) => [customer._id.toString(), customer.name]),
  );

  return {
    providers: providerRecords.map((provider) => {
      const providerUser = providerUserMap.get(provider.userId.toString());
      return {
        id: provider._id.toString(),
        name: providerUser?.name ?? "Unknown provider",
        email: providerUser?.email ?? "",
        categoryName:
          categoryMap.get(provider.categoryId?.toString() ?? "") ?? "Unknown category",
        isVerified: provider.isVerified,
      };
    }),
    users: users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    })),
    reviews: reviews.map((review) => ({
      id: review._id.toString(),
      bookingId: review.bookingId.toString(),
      providerName:
        reviewProviderMap.get(review.providerId.toString()) ?? "Unknown provider",
      customerName:
        reviewCustomerMap.get(review.customerId.toString()) ?? "Unknown customer",
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt.toISOString(),
    })),
    categories: categories.map((category) => ({
      id: category._id.toString(),
      name: category.name,
      slug: category.slug,
      description: category.description,
      isActive: category.isActive,
    })),
    cities: cities.map((city) => ({
      id: city._id.toString(),
      name: city.name,
      slug: city.slug,
      province: city.province,
      isActive: city.isActive,
    })),
  };
}

export async function setProviderVerification(providerId: string, isVerified: boolean) {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(providerId)) {
    throw new AdminServiceError("Provider not found.", "PROVIDER_NOT_FOUND", 404);
  }
  const provider = await ProviderModel.findByIdAndUpdate(
    providerId,
    { $set: { isVerified } },
    { returnDocument: "after", runValidators: true },
  )
    .select("_id isVerified")
    .lean();
  if (!provider) {
    throw new AdminServiceError("Provider not found.", "PROVIDER_NOT_FOUND", 404);
  }
  return { id: provider._id.toString(), isVerified: provider.isVerified };
}

export async function setUserStatus(
  adminUserId: string,
  userId: string,
  status: "active" | "banned",
) {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(userId)) {
    throw new AdminServiceError("User not found.", "USER_NOT_FOUND", 404);
  }
  if (adminUserId === userId) {
    throw new AdminServiceError(
      "You cannot change your own account status.",
      "SELF_STATUS_CHANGE_NOT_ALLOWED",
      400,
    );
  }

  const user = await UserModel.findById(userId).select("role status").lean();
  if (!user) {
    throw new AdminServiceError("User not found.", "USER_NOT_FOUND", 404);
  }
  if (user.role === "admin") {
    throw new AdminServiceError(
      "Another admin account cannot be banned.",
      "ADMIN_STATUS_CHANGE_NOT_ALLOWED",
      403,
    );
  }

  const updated = await UserModel.findByIdAndUpdate(
    userId,
    { $set: { status } },
    { returnDocument: "after", runValidators: true },
  )
    .select("_id status")
    .lean();
  if (!updated) {
    throw new AdminServiceError("User not found.", "USER_NOT_FOUND", 404);
  }
  return { id: updated._id.toString(), status: updated.status };
}

export async function deleteReview(reviewId: string) {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(reviewId)) {
    throw new AdminServiceError("Review not found.", "REVIEW_NOT_FOUND", 404);
  }

  const review = await ReviewModel.findById(reviewId)
    .select("providerId")
    .lean();
  if (!review) {
    throw new AdminServiceError("Review not found.", "REVIEW_NOT_FOUND", 404);
  }

  await ReviewModel.deleteOne({ _id: review._id });
  const [stats] = await ReviewModel.aggregate<{ ratingAvg: number; ratingCount: number }>([
    { $match: { providerId: review.providerId } },
    {
      $group: {
        _id: "$providerId",
        ratingAvg: { $avg: "$rating" },
        ratingCount: { $sum: 1 },
      },
    },
  ]).exec();

  await ProviderModel.findByIdAndUpdate(review.providerId, {
    $set: {
      ratingAvg: stats ? Math.round(stats.ratingAvg * 100) / 100 : 0,
      ratingCount: stats?.ratingCount ?? 0,
    },
  });

  return { id: reviewId };
}

export async function upsertCategory(
  id: string | null,
  input: Record<string, unknown>,
) {
  await connectToDatabase();
  if (id) {
    if (!Types.ObjectId.isValid(id)) {
      throw new AdminServiceError("Category not found.", "CATEGORY_NOT_FOUND", 404);
    }
    const category = await CategoryModel.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: "after", runValidators: true },
    )
      .select("_id name slug description isActive")
      .lean();
    if (!category) {
      throw new AdminServiceError("Category not found.", "CATEGORY_NOT_FOUND", 404);
    }
    return {
      id: category._id.toString(),
      name: category.name,
      slug: category.slug,
      description: category.description,
      isActive: category.isActive,
    };
  }

  const category = await CategoryModel.create(input);
  return {
    id: category._id.toString(),
    name: category.name,
    slug: category.slug,
    description: category.description,
    isActive: category.isActive,
  };
}

export async function upsertCity(id: string | null, input: Record<string, unknown>) {
  await connectToDatabase();
  if (id) {
    if (!Types.ObjectId.isValid(id)) {
      throw new AdminServiceError("City not found.", "CITY_NOT_FOUND", 404);
    }
    const city = await CityModel.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: "after", runValidators: true },
    )
      .select("_id name slug province isActive")
      .lean();
    if (!city) {
      throw new AdminServiceError("City not found.", "CITY_NOT_FOUND", 404);
    }
    return {
      id: city._id.toString(),
      name: city.name,
      slug: city.slug,
      province: city.province,
      isActive: city.isActive,
    };
  }

  const city = await CityModel.create(input);
  return {
    id: city._id.toString(),
    name: city.name,
    slug: city.slug,
    province: city.province,
    isActive: city.isActive,
  };
}

import "server-only";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import CategoryModel from "@/models/Category";
import CityModel from "@/models/City";
import ProviderModel, { type Provider } from "@/models/Provider";
import UserModel from "@/models/User";
import type { ProviderProfileInput } from "@/validators/provider";

const MAX_GALLERY_IMAGES = 8;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export class ProviderServiceError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "ProviderServiceError";
  }
}

export type ProviderCatalogItem = {
  id: string;
  name: string;
  province?: string;
};

export type ProviderProfileData = {
  id: string;
  categoryId: string;
  skills: string[];
  bio: string;
  experienceYears: number;
  price: number;
  cities: string[];
  location: {
    type: "Point";
    coordinates: [number, number];
  };
  gallery: string[];
  availability: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    isAvailable: boolean;
  }[];
  isVerified: boolean;
};

type ProviderAvailability = Provider["availability"][number];

async function assertActiveProvider(userId: string) {
  await connectToDatabase();
  const user = await UserModel.findById(userId).select("role status").lean();

  if (!user || user.role !== "provider" || user.status !== "active") {
    throw new ProviderServiceError(
      "An active provider account is required.",
      "PROVIDER_ACCOUNT_REQUIRED",
      403,
    );
  }
}

function isOwnedCloudinaryImage(urlValue: string): boolean {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName) {
    return false;
  }

  try {
    const url = new URL(urlValue);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.startsWith(`/${cloudName}/image/upload/`)
    );
  } catch {
    return false;
  }
}

export async function getProviderProfileData(userId: string): Promise<{
  profile: ProviderProfileData | null;
  categories: ProviderCatalogItem[];
  cities: ProviderCatalogItem[];
}> {
  await assertActiveProvider(userId);

  const [provider, categories, cities] = await Promise.all([
    ProviderModel.findOne({ userId }).lean(),
    CategoryModel.find({ isActive: true }).sort({ name: 1 }).lean(),
    CityModel.find({ isActive: true }).sort({ name: 1 }).lean(),
  ]);

  const isCompleteProfile =
    provider?.categoryId !== undefined &&
    provider.bio !== undefined &&
    provider.experienceYears !== undefined &&
    provider.price !== undefined &&
    provider.location?.coordinates?.length === 2;

  const profile: ProviderProfileData | null = isCompleteProfile && provider
    ? {
        id: provider._id.toString(),
        categoryId: provider.categoryId.toString(),
        skills: provider.skills,
        bio: provider.bio,
        experienceYears: provider.experienceYears,
        price: provider.price,
        cities: provider.cities.map((cityId: Types.ObjectId) => cityId.toString()),
        location: {
          type: "Point",
          coordinates: [
            provider.location.coordinates[0],
            provider.location.coordinates[1],
          ],
        },
        gallery: provider.gallery,
        availability: provider.availability.map((day: ProviderAvailability) => ({
          dayOfWeek: day.dayOfWeek,
          startTime: day.startTime,
          endTime: day.endTime,
          isAvailable: day.isAvailable,
        })),
        isVerified: provider.isVerified,
      }
    : null;

  return {
    profile,
    categories: categories.map((category) => ({
      id: category._id.toString(),
      name: category.name,
    })),
    cities: cities.map((city) => ({
      id: city._id.toString(),
      name: city.name,
      province: city.province,
    })),
  };
}

export async function saveProviderProfile(
  userId: string,
  input: ProviderProfileInput,
): Promise<ProviderProfileData> {
  await assertActiveProvider(userId);

  const [category, cities] = await Promise.all([
    CategoryModel.findOne({ _id: input.categoryId, isActive: true }).select("_id").lean(),
    CityModel.find({ _id: { $in: input.cities }, isActive: true })
      .select("_id")
      .lean(),
  ]);

  if (!category) {
    throw new ProviderServiceError(
      "Select an active service category.",
      "INVALID_CATEGORY",
      400,
    );
  }

  if (cities.length !== new Set(input.cities).size) {
    throw new ProviderServiceError(
      "One or more selected cities are unavailable.",
      "INVALID_CITY",
      400,
    );
  }

  if (input.gallery.some((imageUrl) => !isOwnedCloudinaryImage(imageUrl))) {
    throw new ProviderServiceError(
      "Gallery images must be uploaded through NearFix.",
      "INVALID_GALLERY_IMAGE",
      400,
    );
  }

  const provider = await ProviderModel.findOneAndUpdate(
    { userId: new Types.ObjectId(userId) },
    {
      $set: {
        categoryId: new Types.ObjectId(input.categoryId),
        skills: [...new Set(input.skills.map((skill) => skill.trim()).filter(Boolean))],
        bio: input.bio,
        experienceYears: input.experienceYears,
        price: input.price,
        cities: input.cities.map((cityId) => new Types.ObjectId(cityId)),
        location: input.location,
        gallery: input.gallery,
        availability: input.availability,
        isVerified: false,
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );

  if (!provider) {
    throw new Error("Provider profile could not be saved.");
  }

  return {
    id: provider._id.toString(),
    categoryId: input.categoryId,
    skills: [...new Set(input.skills.map((skill) => skill.trim()).filter(Boolean))],
    bio: input.bio,
    experienceYears: input.experienceYears,
    price: input.price,
    cities: input.cities,
    location: input.location,
    gallery: input.gallery,
    availability: input.availability,
    isVerified: provider.isVerified,
  };
}

export async function uploadProviderGalleryImage(
  userId: string,
  file: File,
): Promise<string> {
  await assertActiveProvider(userId);

  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new ProviderServiceError(
      "Choose an image smaller than 5 MB.",
      "INVALID_IMAGE_SIZE",
      400,
    );
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new ProviderServiceError(
      "Only JPEG, PNG, and WebP images are supported.",
      "INVALID_IMAGE_TYPE",
      400,
    );
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new ProviderServiceError(
      "Gallery uploads are not configured yet.",
      "CLOUDINARY_NOT_CONFIGURED",
      503,
    );
  }

  const existingProfile = await ProviderModel.findOne({ userId }).select("gallery").lean();
  if ((existingProfile?.gallery.length ?? 0) >= MAX_GALLERY_IMAGES) {
    throw new ProviderServiceError(
      `A profile can contain up to ${MAX_GALLERY_IMAGES} gallery images.`,
      "GALLERY_LIMIT_REACHED",
      409,
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  const buffer = Buffer.from(await file.arrayBuffer());
  const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: `khidmathub/providers/${userId}`,
          resource_type: "image",
          public_id: randomUUID(),
          overwrite: false,
        },
        (error, uploadResult) => {
          if (error) {
            reject(error);
            return;
          }
          if (!uploadResult?.secure_url) {
            reject(new Error("Cloudinary did not return an image URL."));
            return;
          }
          resolve({ secure_url: uploadResult.secure_url });
        },
      )
      .end(buffer);
  });

  return result.secure_url;
}


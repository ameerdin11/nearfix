import "server-only";
import { Types, type PipelineStage } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import CategoryModel from "@/models/Category";
import CityModel from "@/models/City";
import ProviderModel from "@/models/Provider";
import type { ProviderSearchQuery } from "@/validators/search";

export type SearchCatalogItem = {
  id: string;
  name: string;
  province?: string;
};

export type ProviderSearchItem = {
  id: string;
  name: string;
  category: {
    id: string;
    name: string;
  };
  skills: string[];
  bio: string;
  experienceYears: number;
  price: number;
  cities: {
    id: string;
    name: string;
  }[];
  location: {
    type: "Point";
    coordinates: [number, number];
  };
  gallery: string[];
  ratingAvg: number;
  ratingCount: number;
  distanceKm: number | null;
};

type SearchFacetResult = {
  metadata: { total: number }[];
  items: ProviderSearchItem[];
};

export type ProviderSearchResponse = {
  items: ProviderSearchItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categories: SearchCatalogItem[];
  cities: SearchCatalogItem[];
};

function getSort(query: ProviderSearchQuery): Record<string, 1 | -1> {
  switch (query.sort) {
    case "distance":
      return { distanceMeters: 1, _id: 1 };
    case "price_asc":
      return { price: 1, _id: 1 };
    case "price_desc":
      return { price: -1, _id: 1 };
    case "newest":
      return { createdAt: -1, _id: 1 };
    case "rating":
    default:
      return { ratingAvg: -1, ratingCount: -1, _id: 1 };
  }
}

export async function searchProviders(
  query: ProviderSearchQuery,
): Promise<ProviderSearchResponse> {
  await connectToDatabase();

  const providerMatch: Record<string, unknown> = { isVerified: true };
  if (query.categoryId) {
    providerMatch.categoryId = new Types.ObjectId(query.categoryId);
  }
  if (query.cityId) {
    providerMatch.cities = new Types.ObjectId(query.cityId);
  }
  if (query.minRating !== undefined) {
    providerMatch.ratingAvg = { $gte: query.minRating };
  }
  if (query.maxPrice !== undefined) {
    providerMatch.price = { $lte: query.maxPrice };
  }

  const pipeline: PipelineStage[] = [];
  if (query.latitude !== undefined && query.longitude !== undefined) {
    pipeline.push({
      $geoNear: {
        near: {
          type: "Point",
          coordinates: [query.longitude, query.latitude],
        },
        distanceField: "distanceMeters",
        spherical: true,
        maxDistance: query.radiusKm * 1000,
        query: providerMatch,
      },
    });
  } else {
    pipeline.push({ $match: providerMatch });
  }

  pipeline.push(
    {
      $lookup: {
        from: "users",
        localField: "userId",
        foreignField: "_id",
        as: "providerUser",
      },
    },
    { $unwind: "$providerUser" },
    { $match: { "providerUser.status": "active" } },
    {
      $lookup: {
        from: "categories",
        localField: "categoryId",
        foreignField: "_id",
        as: "categoryDoc",
      },
    },
    { $unwind: "$categoryDoc" },
    { $match: { "categoryDoc.isActive": true } },
    {
      $lookup: {
        from: "cities",
        localField: "cities",
        foreignField: "_id",
        as: "cityDocs",
      },
    },
    {
      $addFields: {
        activeCities: {
          $filter: {
            input: "$cityDocs",
            as: "city",
            cond: { $eq: ["$$city.isActive", true] },
          },
        },
      },
    },
    {
      $facet: {
        metadata: [{ $count: "total" }],
        items: [
          { $sort: getSort(query) },
          { $skip: (query.page - 1) * query.pageSize },
          { $limit: query.pageSize },
          {
            $project: {
              _id: 0,
              id: { $toString: "$_id" },
              name: "$providerUser.name",
              category: {
                id: { $toString: "$categoryDoc._id" },
                name: "$categoryDoc.name",
              },
              skills: 1,
              bio: 1,
              experienceYears: 1,
              price: 1,
              cities: {
                $map: {
                  input: "$activeCities",
                  as: "city",
                  in: {
                    id: { $toString: "$$city._id" },
                    name: "$$city.name",
                  },
                },
              },
              location: 1,
              gallery: 1,
              ratingAvg: 1,
              ratingCount: 1,
              distanceKm:
                query.latitude === undefined
                  ? null
                  : { $round: [{ $divide: ["$distanceMeters", 1000] }, 1] },
            },
          },
        ],
      },
    },
  );

  const [facet, categories, cities] = await Promise.all([
    ProviderModel.aggregate<SearchFacetResult>(pipeline).exec().then((result) => result[0]),
    CategoryModel.find({ isActive: true }).sort({ name: 1 }).lean(),
    CityModel.find({ isActive: true }).sort({ name: 1 }).lean(),
  ]);

  const total = facet?.metadata[0]?.total ?? 0;
  return {
    items: facet?.items ?? [],
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(total / query.pageSize),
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

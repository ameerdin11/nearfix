import { apiError, apiSuccess } from "@/lib/api-response";
import { searchProviders } from "@/services/search.service";
import { providerSearchSchema } from "@/validators/search";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = providerSearchSchema.safeParse({
    categoryId: params.get("categoryId"),
    cityId: params.get("cityId"),
    minRating: params.get("minRating"),
    maxPrice: params.get("maxPrice"),
    latitude: params.get("latitude"),
    longitude: params.get("longitude"),
    radiusKm: params.get("radiusKm") ?? undefined,
    page: params.get("page") ?? undefined,
    pageSize: params.get("pageSize") ?? undefined,
    sort: params.get("sort") || undefined,
  });

  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      "Search filters are invalid.",
      400,
      parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  try {
    return apiSuccess(await searchProviders(parsed.data));
  } catch (error) {
    console.error("Provider search failed.", error);
    return apiError(
      "PROVIDER_SEARCH_FAILED",
      "Search is temporarily unavailable. Please try again.",
      500,
    );
  }
}

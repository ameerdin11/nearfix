import { apiError, apiSuccess } from "@/lib/api-response";
import { requireProviderUser } from "@/lib/provider-auth";
import {
  getProviderProfileData,
  ProviderServiceError,
  saveProviderProfile,
} from "@/services/provider.service";
import { providerProfileSchema } from "@/validators/provider";

function providerErrorResponse(error: unknown) {
  if (error instanceof ProviderServiceError) {
    return apiError(error.code, error.message, error.statusCode);
  }

  console.error("Provider profile request failed.", error);
  return apiError(
    "PROVIDER_PROFILE_FAILED",
    "The provider profile request could not be completed.",
    500,
  );
}

export async function GET() {
  const auth = await requireProviderUser();
  if ("response" in auth) {
    return auth.response;
  }

  try {
    return apiSuccess(await getProviderProfileData(auth.userId));
  } catch (error) {
    return providerErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  const auth = await requireProviderUser();
  if ("response" in auth) {
    return auth.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  const parsed = providerProfileSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      "Check the profile details and try again.",
      400,
      parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  try {
    return apiSuccess(await saveProviderProfile(auth.userId, parsed.data));
  } catch (error) {
    return providerErrorResponse(error);
  }
}

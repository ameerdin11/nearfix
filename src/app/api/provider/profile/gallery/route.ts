import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api-response";
import { requireProviderUser } from "@/lib/provider-auth";
import {
  ProviderServiceError,
  uploadProviderGalleryImage,
} from "@/services/provider.service";

const imageSchema = z.object({
  image: z
    .instanceof(File)
    .refine((image) => image.size > 0, "Choose an image.")
    .refine((image) => image.size <= 5 * 1024 * 1024, "Image must be 5 MB or smaller.")
    .refine(
      (image) => ["image/jpeg", "image/png", "image/webp"].includes(image.type),
      "Only JPEG, PNG, and WebP images are supported.",
    ),
});

export async function POST(request: Request) {
  const auth = await requireProviderUser();
  if ("response" in auth) {
    return auth.response;
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return apiError("INVALID_FORM_DATA", "Upload a valid image file.", 400);
  }

  const parsed = imageSchema.safeParse({ image: formData.get("image") });
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      "Choose a valid gallery image.",
      400,
      parsed.error.issues.map((issue) => issue.message),
    );
  }

  try {
    const url = await uploadProviderGalleryImage(auth.userId, parsed.data.image);
    return apiSuccess({ url }, 201);
  } catch (error) {
    if (error instanceof ProviderServiceError) {
      return apiError(error.code, error.message, error.statusCode);
    }

    console.error("Provider gallery upload failed.", error);
    return apiError(
      "GALLERY_UPLOAD_FAILED",
      "The image could not be uploaded. Please try again.",
      502,
    );
  }
}

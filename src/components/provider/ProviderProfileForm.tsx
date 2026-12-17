"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { getCityOptions } from "@/lib/city-options";
import {
  providerProfileFormSchema,
  providerProfileSchema,
  type ProviderProfileFormValues,
} from "@/validators/provider";

const LocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-600">
      Loading map...
    </div>
  ),
});

type CatalogItem = {
  id: string;
  name: string;
  province?: string;
};

type ProviderProfile = {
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

type ApiResult<T> = {
  data: T | null;
  error: {
    message: string;
  } | null;
};

type ProfileData = {
  profile: ProviderProfile | null;
  categories: CatalogItem[];
  cities: CatalogItem[];
};

const daysOfWeek = [
  { value: "0", label: "Sunday" },
  { value: "1", label: "Monday" },
  { value: "2", label: "Tuesday" },
  { value: "3", label: "Wednesday" },
  { value: "4", label: "Thursday" },
  { value: "5", label: "Friday" },
  { value: "6", label: "Saturday" },
];

const defaultValues: ProviderProfileFormValues = {
  categoryId: "",
  skillsText: "",
  bio: "",
  experienceYears: 0,
  price: 0,
  cities: [],
  longitude: 0,
  latitude: 0,
  gallery: [],
  availabilityDays: ["1", "2", "3", "4", "5", "6"],
  startTime: "09:00",
  endTime: "18:00",
};

export default function ProviderProfileForm() {
  const [categories, setCategories] = useState<CatalogItem[]>([]);
  const [cities, setCities] = useState<CatalogItem[]>([]);
  const [citySearch, setCitySearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ProviderProfileFormValues>({
    resolver: zodResolver(providerProfileFormSchema),
    defaultValues,
  });

  const longitude = useWatch({ control, name: "longitude" });
  const latitude = useWatch({ control, name: "latitude" });
  const gallery = useWatch({ control, name: "gallery" });
  const visibleCities = useMemo(
    () => getCityOptions(cities, citySearch),
    [cities, citySearch],
  );

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch("/api/provider/profile", { cache: "no-store" });
        const result = (await response.json()) as ApiResult<ProfileData>;

        if (!response.ok || !result.data) {
          throw new Error(result.error?.message ?? "Could not load the profile.");
        }

        if (!active) {
          return;
        }

        setCategories(result.data.categories);
        setCities(result.data.cities);

        const profile = result.data.profile;
        if (profile) {
          setValue("categoryId", profile.categoryId);
          setValue("skillsText", profile.skills.join(", "));
          setValue("bio", profile.bio);
          setValue("experienceYears", profile.experienceYears);
          setValue("price", profile.price);
          setValue("cities", profile.cities);
          setValue("longitude", profile.location.coordinates[0]);
          setValue("latitude", profile.location.coordinates[1]);
          setValue("gallery", profile.gallery);
          setValue(
            "availabilityDays",
            profile.availability
              .filter((day) => day.isAvailable)
              .map((day) => String(day.dayOfWeek)),
          );
          if (profile.availability[0]) {
            setValue("startTime", profile.availability[0].startTime);
            setValue("endTime", profile.availability[0].endTime);
          }
          setIsVerified(profile.isVerified);
        }
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "Could not load the profile.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [setValue]);

  async function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const image = event.currentTarget.files?.[0];
    event.currentTarget.value = "";

    if (!image) {
      return;
    }

    if (gallery.length >= 8) {
      setFormError("A profile can contain up to 8 gallery images.");
      return;
    }

    setFormError(null);
    setIsUploading(true);
    try {
      const body = new FormData();
      body.append("image", image);
      const response = await fetch("/api/provider/profile/gallery", {
        method: "POST",
        body,
      });
      const result = (await response.json()) as ApiResult<{ url: string }>;

      if (!response.ok || !result.data) {
        setFormError(result.error?.message ?? "Image upload failed.");
        return;
      }

      setValue("gallery", [...gallery, result.data.url], {
        shouldDirty: true,
        shouldValidate: true,
      });
    } catch {
      setFormError("Image upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  }

  async function onSubmit(values: ProviderProfileFormValues) {
    setFormError(null);
    setSuccessMessage(null);

    const parsed = providerProfileSchema.safeParse({
      categoryId: values.categoryId,
      skills: values.skillsText
        .split(/[,\n]/)
        .map((skill) => skill.trim())
        .filter(Boolean),
      bio: values.bio,
      experienceYears: values.experienceYears,
      price: values.price,
      cities: values.cities,
      location: {
        type: "Point",
        coordinates: [values.longitude, values.latitude],
      },
      gallery: values.gallery,
      availability: values.availabilityDays.map((day) => ({
        dayOfWeek: Number(day),
        startTime: values.startTime,
        endTime: values.endTime,
        isAvailable: true,
      })),
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check your profile details.");
      return;
    }

    try {
      const response = await fetch("/api/provider/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = (await response.json()) as ApiResult<ProviderProfile>;

      if (!response.ok || !result.data) {
        setFormError(result.error?.message ?? "Profile could not be saved.");
        return;
      }

      setIsVerified(result.data.isVerified);
      setSuccessMessage("Profile saved. It will need admin verification before appearing in search.");
    } catch {
      setFormError("Profile could not be saved. Please try again.");
    }
  }

  if (isLoading) {
    return (
      <p className="rounded-xl bg-white p-6 text-slate-600" role="status">
        Loading your provider profile...
      </p>
    );
  }

  return (
    <form className="space-y-8" onSubmit={handleSubmit(onSubmit)} noValidate>
      {loadError && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {loadError}
        </p>
      )}

      {(categories.length === 0 || cities.length === 0) && !loadError && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Categories and cities are not seeded yet. Run{" "}
          <code>npm run seed -- --confirm</code> against your development database.
        </p>
      )}

      <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
        <div>
          <h2 className="text-xl font-semibold">Service details</h2>
          <p className="mt-1 text-sm text-slate-600">
            Share what you do and where you are available.
          </p>
        </div>

        {isVerified && (
          <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Your profile is verified. Saving changes will send it for verification again.
          </p>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="provider-category">
            Service category
          </label>
          <select
            {...register("categoryId")}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
            id="provider-category"
          >
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <p className="mt-1 text-sm text-red-700">{errors.categoryId.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="provider-skills">
            Skills <span className="font-normal text-slate-500">(comma-separated)</span>
          </label>
          <input
            {...register("skillsText")}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            id="provider-skills"
            placeholder="AC repair, installation, maintenance"
          />
          {errors.skillsText && (
            <p className="mt-1 text-sm text-red-700">{errors.skillsText.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="provider-bio">
            About your service
          </label>
          <textarea
            {...register("bio")}
            className="min-h-28 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            id="provider-bio"
            maxLength={2000}
            placeholder="Describe your experience and the work you provide."
            rows={4}
          />
          {errors.bio && <p className="mt-1 text-sm text-red-700">{errors.bio.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="provider-experience">
              Experience (years)
            </label>
            <input
              {...register("experienceYears", { valueAsNumber: true })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="provider-experience"
              max={70}
              min={0}
              type="number"
            />
            {errors.experienceYears && (
              <p className="mt-1 text-sm text-red-700">{errors.experienceYears.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="provider-price">
              Starting price (PKR)
            </label>
            <input
              {...register("price", { valueAsNumber: true })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="provider-price"
              min={0}
              step="100"
              type="number"
            />
            {errors.price && (
              <p className="mt-1 text-sm text-red-700">{errors.price.message}</p>
            )}
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Cities you serve</legend>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="provider-city-search">
            Search cities
          </label>
          <input
            className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            id="provider-city-search"
            onChange={(event) => setCitySearch(event.target.value)}
            placeholder="Type a city or province"
            type="search"
            value={citySearch}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            {visibleCities.map((city) => (
              <label className="flex items-center gap-2 text-sm" key={city.id}>
                <input
                  {...register("cities")}
                  className="size-4 accent-orange-500"
                  type="checkbox"
                  value={city.id}
                />
                <span>
                  {city.name}
                  {city.province ? `, ${city.province}` : ""}
                </span>
              </label>
            ))}
          </div>
          {visibleCities.length === 0 && (
            <p className="mt-2 text-xs text-slate-500">No matching cities.</p>
          )}
          {errors.cities && (
            <p className="mt-1 text-sm text-red-700">{errors.cities.message}</p>
          )}
        </fieldset>
      </section>

      <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
        <div>
          <h2 className="text-xl font-semibold">Service location</h2>
          <p className="mt-1 text-sm text-slate-600">
            Click the map to set your location, or enter longitude and latitude.
          </p>
        </div>

        <LocationPicker
          coordinates={[longitude, latitude]}
          onChange={([nextLongitude, nextLatitude]) => {
            setValue("longitude", Number(nextLongitude.toFixed(6)), {
              shouldDirty: true,
              shouldValidate: true,
            });
            setValue("latitude", Number(nextLatitude.toFixed(6)), {
              shouldDirty: true,
              shouldValidate: true,
            });
          }}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="provider-longitude">
              Longitude
            </label>
            <input
              {...register("longitude", { valueAsNumber: true })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="provider-longitude"
              max={78}
              min={60}
              step="any"
              type="number"
            />
            {errors.longitude && (
              <p className="mt-1 text-sm text-red-700">{errors.longitude.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="provider-latitude">
              Latitude
            </label>
            <input
              {...register("latitude", { valueAsNumber: true })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="provider-latitude"
              max={37}
              min={23}
              step="any"
              type="number"
            />
            {errors.latitude && (
              <p className="mt-1 text-sm text-red-700">{errors.latitude.message}</p>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div>
          <h2 className="text-xl font-semibold">Availability</h2>
          <p className="mt-1 text-sm text-slate-600">
            Set the days and hours you normally accept service requests.
          </p>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Available days</legend>
          <div className="grid gap-2 sm:grid-cols-4">
            {daysOfWeek.map((day) => (
              <label className="flex items-center gap-2 text-sm" key={day.value}>
                <input
                  {...register("availabilityDays")}
                  className="size-4 accent-orange-500"
                  type="checkbox"
                  value={day.value}
                />
                {day.label}
              </label>
            ))}
          </div>
          {errors.availabilityDays && (
            <p className="mt-1 text-sm text-red-700">
              {errors.availabilityDays.message}
            </p>
          )}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="provider-start-time">
              Start time
            </label>
            <input
              {...register("startTime")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="provider-start-time"
              type="time"
            />
            {errors.startTime && (
              <p className="mt-1 text-sm text-red-700">{errors.startTime.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="provider-end-time">
              End time
            </label>
            <input
              {...register("endTime")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="provider-end-time"
              type="time"
            />
            {errors.endTime && (
              <p className="mt-1 text-sm text-red-700">{errors.endTime.message}</p>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
        <div>
          <h2 className="text-xl font-semibold">Work gallery</h2>
          <p className="mt-1 text-sm text-slate-600">
            Add up to 8 JPEG, PNG, or WebP images. Each image must be 5 MB or smaller.
          </p>
        </div>
        <input
          accept="image/jpeg,image/png,image/webp"
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-orange-50 file:px-4 file:py-2 file:font-semibold file:text-orange-700"
          disabled={isUploading || gallery.length >= 8}
          onChange={uploadImage}
          type="file"
        />
        {isUploading && <p className="text-sm text-slate-600">Uploading image...</p>}
        {gallery.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {gallery.map((imageUrl) => (
              <div className="relative" key={imageUrl}>
                <Image
                  alt="Provider work sample"
                  className="h-28 w-full rounded-lg object-cover"
                  height={112}
                  src={imageUrl}
                  unoptimized
                  width={160}
                />
                <button
                  aria-label="Remove gallery image"
                  className="absolute right-1 top-1 rounded bg-white/90 px-2 py-1 text-xs font-medium text-red-700"
                  onClick={() =>
                    setValue(
                      "gallery",
                      gallery.filter((url) => url !== imageUrl),
                      { shouldDirty: true },
                    )
                  }
                  type="button"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
        {errors.gallery && (
          <p className="text-sm text-red-700">{errors.gallery.message}</p>
        )}
      </section>

      {formError && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {formError}
        </p>
      )}
      {successMessage && (
        <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          {successMessage}
        </p>
      )}

      <button
        className="w-full rounded-xl bg-orange-500 px-5 py-3 font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        disabled={isSubmitting || isUploading || categories.length === 0 || cities.length === 0}
        type="submit"
      >
        {isSubmitting ? "Saving profile..." : "Save provider profile"}
      </button>
    </form>
  );
}

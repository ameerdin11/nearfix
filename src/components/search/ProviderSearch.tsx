"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Brand from "@/components/Brand";
import { getCityOptions } from "@/lib/city-options";

type SearchCatalogItem = {
  id: string;
  name: string;
  province?: string;
};

type ProviderSearchItem = {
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
  gallery: string[];
  ratingAvg: number;
  ratingCount: number;
  distanceKm: number | null;
};

type SearchResponse = {
  items: ProviderSearchItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categories: SearchCatalogItem[];
  cities: SearchCatalogItem[];
};

const emptyCities: SearchCatalogItem[] = [];

type ApiResult<T> = {
  data: T | null;
  error: {
    message: string;
  } | null;
};

type SortOption = "distance" | "rating" | "price_asc" | "price_desc" | "newest";

type SearchFilters = {
  categoryId: string;
  cityId: string;
  minRating: string;
  maxPrice: string;
  radiusKm: string;
  sort: SortOption;
  page: number;
  location: {
    latitude: number;
    longitude: number;
  } | null;
};

const initialFilters: SearchFilters = {
  categoryId: "",
  cityId: "",
  minRating: "",
  maxPrice: "",
  radiusKm: "25",
  sort: "rating",
  page: 1,
  location: null,
};

function createQuery(filters: SearchFilters) {
  const params = new URLSearchParams({
    page: String(filters.page),
    pageSize: "12",
    sort: filters.sort,
  });

  if (filters.categoryId) params.set("categoryId", filters.categoryId);
  if (filters.cityId) params.set("cityId", filters.cityId);
  if (filters.minRating) params.set("minRating", filters.minRating);
  if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
  if (filters.location) {
    params.set("latitude", String(filters.location.latitude));
    params.set("longitude", String(filters.location.longitude));
    params.set("radiusKm", filters.radiusKm);
  }

  return params.toString();
}

function formatPrice(price: number) {
  return `PKR ${new Intl.NumberFormat("en-PK").format(price)}`;
}

export default function ProviderSearch() {
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [citySearch, setCitySearch] = useState("");
  const query = useMemo(() => createQuery(filters), [filters]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProviders() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const response = await fetch(`/api/providers?${query}`, {
          signal: controller.signal,
        });
        const payload = (await response.json()) as ApiResult<SearchResponse>;

        if (!response.ok || !payload.data) {
          throw new Error(payload.error?.message ?? "Could not load providers.");
        }

        setResult(payload.data);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        setErrorMessage(
          error instanceof Error ? error.message : "Could not load providers.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadProviders();
    return () => controller.abort();
  }, [query]);

  function updateFilter<K extends keyof SearchFilters>(
    key: K,
    value: SearchFilters[K],
  ) {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  }

  function useMyLocation() {
    setErrorMessage(null);
    if (!navigator.geolocation) {
      setErrorMessage("Location services are not available in this browser.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setFilters((current) => ({
          ...current,
          location: {
            latitude: coords.latitude,
            longitude: coords.longitude,
          },
          sort: "distance",
          page: 1,
        }));
        setIsLocating(false);
      },
      (error) => {
        setErrorMessage(
          error.code === error.PERMISSION_DENIED
            ? "Allow location access in your browser to search nearby."
            : "Your location could not be determined. Try again or search by city.",
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 12_000 },
    );
  }

  function clearLocation() {
    setFilters((current) => ({
      ...current,
      location: null,
      sort: current.sort === "distance" ? "rating" : current.sort,
      page: 1,
    }));
  }

  const categories = result?.categories ?? [];
  const cities = result?.cities ?? emptyCities;
  const visibleCities = useMemo(
    () => getCityOptions(cities, citySearch),
    [cities, citySearch],
  );
  const hasCatalog = categories.length > 0 && cities.length > 0;

  return (
    <main className="min-h-screen bg-[#f4f9fb] px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-between gap-4">
          <Brand />
          <Link className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-orange-200 hover:text-orange-700" href="/login">
            Sign in
          </Link>
        </div>
        <header className="mb-8 mt-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-700">
            Find local help
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Find a trusted service provider</h1>
          <p className="mt-2 text-slate-600">
            Compare verified local professionals by service, city, rating, and price.
          </p>
        </header>

        <form
          className="mb-8 grid gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_16px_50px_-36px_rgba(15,23,42,0.28)] sm:grid-cols-2 sm:p-6 lg:grid-cols-4"
          onSubmit={(event) => {
            event.preventDefault();
            setFilters((current) => ({ ...current, page: 1 }));
          }}
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="search-category">
              Category
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              id="search-category"
              onChange={(event) => updateFilter("categoryId", event.target.value)}
              value={filters.categoryId}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="search-city-search">
              Search cities
            </label>
            <input
              className="mb-2 w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="search-city-search"
              onChange={(event) => setCitySearch(event.target.value)}
              placeholder="Type a city or province"
              type="search"
              value={citySearch}
            />
            <label className="mb-1.5 block text-sm font-medium" htmlFor="search-city">
              City
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              id="search-city"
              onChange={(event) => updateFilter("cityId", event.target.value)}
              value={filters.cityId}
            >
              <option value="">All cities</option>
              {visibleCities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                  {city.province ? `, ${city.province}` : ""}
                </option>
              ))}
            </select>
            {visibleCities.length === 0 && (
              <p className="mt-1 text-xs text-slate-500">No matching cities.</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="search-rating">
              Minimum rating
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              id="search-rating"
              onChange={(event) => updateFilter("minRating", event.target.value)}
              value={filters.minRating}
            >
              <option value="">Any rating</option>
              <option value="3">3+ stars</option>
              <option value="4">4+ stars</option>
              <option value="4.5">4.5+ stars</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="search-price">
              Maximum starting price (PKR)
            </label>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="search-price"
              min={0}
              onChange={(event) => updateFilter("maxPrice", event.target.value)}
              placeholder="Any price"
              type="number"
              value={filters.maxPrice}
            />
          </div>

          <div className="flex flex-wrap items-end gap-3 sm:col-span-2 lg:col-span-4">
            <button
              className="rounded-xl bg-orange-500 px-4 py-2.5 font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600 disabled:opacity-60"
              disabled={isLocating}
              onClick={useMyLocation}
              type="button"
            >
              {isLocating
                ? "Finding your location..."
                : filters.location
                  ? "Update my location"
                  : "Search near me"}
            </button>
            {filters.location && (
              <>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  Within
                  <select
                    className="rounded-lg border border-slate-300 bg-white px-2 py-2"
                    onChange={(event) => updateFilter("radiusKm", event.target.value)}
                    value={filters.radiusKm}
                  >
                    {[5, 10, 25, 50, 100].map((radius) => (
                      <option key={radius} value={radius}>
                        {radius} km
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
                  onClick={clearLocation}
                  type="button"
                >
                  Clear location
                </button>
              </>
            )}

            <label className="ml-auto flex items-center gap-2 text-sm text-slate-700">
              Sort by
              <select
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5"
                onChange={(event) =>
                  updateFilter("sort", event.target.value as SortOption)
                }
                value={filters.sort}
              >
                {filters.location && <option value="distance">Nearest</option>}
                <option value="rating">Highest rated</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="newest">Recently added</option>
              </select>
            </label>
          </div>

          {errorMessage && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 sm:col-span-2 lg:col-span-4" role="alert">
              {errorMessage}
            </p>
          )}
        </form>

        {!hasCatalog && !isLoading && !errorMessage && (
          <p className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
            No service categories or cities are available yet. Seed the catalog to get started.
          </p>
        )}

        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="text-sm text-slate-600" aria-live="polite">
            {isLoading
              ? "Searching providers..."
              : `${result?.total ?? 0} verified ${result?.total === 1 ? "provider" : "providers"} found`}
          </p>
          {result && result.totalPages > 0 && (
            <p className="text-sm text-slate-500">
              Page {result.page} of {result.totalPages}
            </p>
          )}
        </div>

        {isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading providers">
            {[1, 2, 3].map((item) => (
              <div
                className="h-64 animate-pulse rounded-2xl bg-slate-200"
                key={item}
              />
            ))}
          </div>
        )}

        {!isLoading && result?.items.length === 0 && !errorMessage && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h2 className="text-lg font-semibold">No providers match those filters</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try a different city, a wider price range, or fewer filters.
            </p>
          </div>
        )}

        {!isLoading && result && result.items.length > 0 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {result.items.map((provider) => (
                <article
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  key={provider.id}
                >
                  {provider.gallery[0] ? (
                    <div className="relative h-44 bg-slate-100">
                      <Image
                        alt={`Work gallery for ${provider.name}`}
                        className="object-cover"
                        fill
                        src={provider.gallery[0]}
                        unoptimized
                      />
                    </div>
                  ) : (
                    <div className="flex h-32 items-center justify-center bg-orange-50 text-sm font-medium text-orange-800">
                      {provider.category.name}
                    </div>
                  )}
                  <div className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-semibold">{provider.name}</h2>
                        <p className="mt-0.5 text-sm font-medium text-orange-700">
                          {provider.category.name}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                        Verified
                      </span>
                    </div>
                    <p className="line-clamp-3 text-sm leading-6 text-slate-600">
                      {provider.bio}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {provider.skills.slice(0, 3).map((skill) => (
                        <span
                          className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700"
                          key={skill}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                      <span className="font-semibold">{formatPrice(provider.price)}</span>
                      <span className="text-slate-600">
                        {provider.ratingCount > 0
                          ? `${provider.ratingAvg.toFixed(1)} / 5 (${provider.ratingCount})`
                          : "No reviews yet"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{provider.cities.map((city) => city.name).join(", ")}</span>
                      <span>
                        {provider.distanceKm !== null
                          ? `${provider.distanceKm} km away`
                          : `${provider.experienceYears} years' experience`}
                      </span>
                    </div>
                    <Link
                      className="inline-flex w-full justify-center rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
                      href={`/bookings/new/${provider.id}`}
                    >
                      Request booking
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Search result pages">
              <button
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
                disabled={filters.page <= 1 || isLoading}
                onClick={() =>
                  setFilters((current) => ({ ...current, page: current.page - 1 }))
                }
                type="button"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600">
                {result.page} / {result.totalPages}
              </span>
              <button
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
                disabled={filters.page >= result.totalPages || isLoading}
                onClick={() =>
                  setFilters((current) => ({ ...current, page: current.page + 1 }))
                }
                type="button"
              >
                Next
              </button>
            </nav>
          </>
        )}
      </div>
    </main>
  );
}

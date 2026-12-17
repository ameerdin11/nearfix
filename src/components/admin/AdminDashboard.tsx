"use client";

import { useEffect, useState } from "react";
import Brand from "@/components/Brand";
import SignOutButton from "@/components/auth/SignOutButton";
import type { AdminOverview } from "@/services/admin.service";

type ApiResult<T> = { data: T | null; error: { message: string } | null };

type CatalogDraft = {
  name: string;
  slug: string;
  description: string;
  province: string;
  isActive: boolean;
};

const emptyDraft: CatalogDraft = {
  name: "",
  slug: "",
  description: "",
  province: "",
  isActive: true,
};

async function apiRequest<T>(
  path: string,
  method: "PATCH" | "POST" | "DELETE",
  body?: Record<string, unknown>,
) {
  const response = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = (await response.json()) as ApiResult<T>;
  if (!response.ok || !payload.data) {
    throw new Error(payload.error?.message ?? "The admin action could not be completed.");
  }
  return payload.data;
}

export default function AdminDashboard() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<
    "providers" | "users" | "reviews" | "categories" | "cities"
  >("providers");
  const [categoryDraft, setCategoryDraft] = useState(emptyDraft);
  const [cityDraft, setCityDraft] = useState(emptyDraft);

  async function loadOverview() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/admin/overview");
      const payload = (await response.json()) as ApiResult<AdminOverview>;
      if (!response.ok || !payload.data) {
        throw new Error(payload.error?.message ?? "Could not load admin data.");
      }
      setOverview(payload.data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not load admin data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitialOverview() {
      try {
        const response = await fetch("/api/admin/overview", {
          signal: controller.signal,
        });
        const payload = (await response.json()) as ApiResult<AdminOverview>;
        if (!response.ok || !payload.data) {
          throw new Error(payload.error?.message ?? "Could not load admin data.");
        }
        setOverview(payload.data);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        setErrorMessage(error instanceof Error ? error.message : "Could not load admin data.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadInitialOverview();
    return () => controller.abort();
  }, []);

  async function runAction(
    id: string,
    action: () => Promise<unknown>,
  ) {
    setBusyId(id);
    setErrorMessage(null);
    try {
      await action();
      await loadOverview();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The action failed.");
      setBusyId(null);
    }
  }

  async function createCategory() {
    await runAction("category-create", async () => {
      await apiRequest(
        "/api/admin/categories",
        "POST",
        {
          name: categoryDraft.name,
          slug: categoryDraft.slug,
          description: categoryDraft.description,
          isActive: categoryDraft.isActive,
        },
      );
      setCategoryDraft(emptyDraft);
    });
  }

  async function createCity() {
    await runAction("city-create", async () => {
      await apiRequest(
        "/api/admin/cities",
        "POST",
        {
          name: cityDraft.name,
          slug: cityDraft.slug,
          province: cityDraft.province,
          isActive: cityDraft.isActive,
        },
      );
      setCityDraft(emptyDraft);
    });
  }

  const sections = [
    ["providers", "Providers"],
    ["users", "Users"],
    ["reviews", "Reviews"],
    ["categories", "Categories"],
    ["cities", "Cities"],
  ] as const;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="flex items-center justify-between gap-4">
          <Brand />
          <SignOutButton />
        </header>

        <section className="mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-700">
            Administration
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Admin dashboard</h1>
          <p className="mt-2 text-slate-600">
            Verify providers, manage users and reviews, and maintain service catalogs.
          </p>
        </section>

        {!loading && overview && (
          <section aria-label="Admin overview" className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Providers", overview.providers.length, "profiles in the directory"],
              ["Pending review", overview.providers.filter((provider) => !provider.isVerified).length, "awaiting verification"],
              ["Users", overview.users.length, "registered accounts"],
              ["Service areas", overview.cities.length, "active and inactive cities"],
            ].map(([label, count, description]) => (
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={label}>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">{count}</p>
                <p className="mt-1 text-xs text-slate-500">{description}</p>
              </article>
            ))}
          </section>
        )}

        <nav className="mt-7 flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm" aria-label="Admin sections">
          {sections.map(([section, label]) => (
            <button
              className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold ${
                activeSection === section
                  ? "bg-orange-500 text-white shadow-sm"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
              key={section}
              onClick={() => setActiveSection(section)}
              type="button"
            >
              {label}
            </button>
          ))}
        </nav>

        {errorMessage && (
          <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {errorMessage}
          </p>
        )}
        {loading && (
          <div className="mt-6 h-56 animate-pulse rounded-2xl bg-slate-200" aria-label="Loading admin data" />
        )}

        {!loading && overview && activeSection === "providers" && (
          <section className="mt-6">
            {overview.providers.length === 0 ? (
              <EmptyState text="No provider profiles found." />
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {overview.providers.map((provider) => (
                  <article className="rounded-2xl border border-slate-200 bg-white p-5" key={provider.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-semibold">{provider.name}</h2>
                        <p className="text-sm text-slate-600">{provider.email}</p>
                        <p className="mt-1 text-sm text-orange-700">{provider.categoryName}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${provider.isVerified ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
                        {provider.isVerified ? "Verified" : "Pending"}
                      </span>
                    </div>
                    <button
                      className="mt-4 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
                      disabled={busyId !== null}
                      onClick={() =>
                        void runAction(provider.id, () =>
                          apiRequest(
                            `/api/admin/providers/${provider.id}`,
                            "PATCH",
                            { isVerified: !provider.isVerified },
                          ),
                        )
                      }
                      type="button"
                    >
                      {busyId === provider.id
                        ? "Updating..."
                        : provider.isVerified
                          ? "Remove verification"
                          : "Verify provider"}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {!loading && overview && activeSection === "users" && (
          <section className="mt-6">
            {overview.users.length === 0 ? (
              <EmptyState text="No users found." />
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {overview.users.map((user) => (
                  <article className="rounded-2xl border border-slate-200 bg-white p-5" key={user.id}>
                    <h2 className="font-semibold">{user.name}</h2>
                    <p className="text-sm text-slate-600">{user.email}</p>
                    <p className="mt-1 text-xs capitalize text-slate-500">
                      {user.role} · {user.status}
                    </p>
                    {user.role !== "admin" && (
                      <button
                        className={`mt-4 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-60 ${
                          user.status === "active"
                            ? "border border-red-200 text-red-700 hover:bg-red-50"
                            : "bg-orange-500 text-white hover:bg-orange-600"
                        }`}
                        disabled={busyId !== null}
                        onClick={() =>
                          void runAction(user.id, () =>
                            apiRequest(
                              `/api/admin/users/${user.id}`,
                              "PATCH",
                              { status: user.status === "active" ? "banned" : "active" },
                            ),
                          )
                        }
                        type="button"
                      >
                        {busyId === user.id
                          ? "Updating..."
                          : user.status === "active"
                            ? "Ban user"
                            : "Reactivate user"}
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {!loading && overview && activeSection === "reviews" && (
          <section className="mt-6 space-y-4">
            {overview.reviews.length === 0 ? (
              <EmptyState text="No reviews found." />
            ) : (
              overview.reviews.map((review) => (
                <article className="rounded-2xl border border-slate-200 bg-white p-5" key={review.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-semibold">
                        {review.providerName} · {review.rating} / 5
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">By {review.customerName}</p>
                      {review.comment && (
                        <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">
                          {review.comment}
                        </p>
                      )}
                    </div>
                    <button
                      className="shrink-0 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                      disabled={busyId !== null}
                      onClick={() =>
                        void runAction(review.id, () =>
                          apiRequest(
                            `/api/admin/reviews/${review.id}`,
                            "DELETE",
                          ),
                        )
                      }
                      type="button"
                    >
                      {busyId === review.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {!loading && overview && activeSection === "categories" && (
          <section className="mt-6">
            <CatalogForm
              draft={categoryDraft}
              kind="category"
              onChange={setCategoryDraft}
              onSubmit={() => void createCategory()}
              busy={busyId === "category-create"}
            />
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {overview.categories.length === 0 ? (
                <EmptyState text="No categories found." />
              ) : (
                overview.categories.map((category) => (
                  <article className="rounded-2xl border border-slate-200 bg-white p-5" key={category.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-semibold">{category.name}</h2>
                        <p className="text-xs text-slate-500">{category.slug}</p>
                        {category.description && (
                          <p className="mt-2 text-sm text-slate-600">{category.description}</p>
                        )}
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${category.isActive ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>
                        {category.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <button
                      className="mt-4 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
                      disabled={busyId !== null}
                      onClick={() =>
                        void runAction(category.id, () =>
                          apiRequest(
                            `/api/admin/categories/${category.id}`,
                            "PATCH",
                            { isActive: !category.isActive },
                          ),
                        )
                      }
                      type="button"
                    >
                      {busyId === category.id
                        ? "Updating..."
                        : category.isActive
                          ? "Deactivate"
                          : "Activate"}
                    </button>
                  </article>
                ))
              )}
            </div>
          </section>
        )}

        {!loading && overview && activeSection === "cities" && (
          <section className="mt-6">
            <CatalogForm
              draft={cityDraft}
              kind="city"
              onChange={setCityDraft}
              onSubmit={() => void createCity()}
              busy={busyId === "city-create"}
            />
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {overview.cities.length === 0 ? (
                <EmptyState text="No cities found." />
              ) : (
                overview.cities.map((city) => (
                  <article className="rounded-2xl border border-slate-200 bg-white p-5" key={city.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-semibold">{city.name}</h2>
                        <p className="text-sm text-slate-600">{city.province}</p>
                        <p className="text-xs text-slate-500">{city.slug}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${city.isActive ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>
                        {city.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <button
                      className="mt-4 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
                      disabled={busyId !== null}
                      onClick={() =>
                        void runAction(city.id, () =>
                          apiRequest(
                            `/api/admin/cities/${city.id}`,
                            "PATCH",
                            { isActive: !city.isActive },
                          ),
                        )
                      }
                      type="button"
                    >
                      {busyId === city.id
                        ? "Updating..."
                        : city.isActive
                          ? "Deactivate"
                          : "Activate"}
                    </button>
                  </article>
                ))
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-600">
      {text}
    </div>
  );
}

function CatalogForm({
  draft,
  kind,
  onChange,
  onSubmit,
  busy,
}: {
  draft: CatalogDraft;
  kind: "category" | "city";
  onChange: (draft: CatalogDraft) => void;
  onSubmit: () => void;
  busy: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="font-semibold">Add {kind}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          className="rounded-lg border border-slate-300 px-3 py-2.5"
          onChange={(event) => onChange({ ...draft, name: event.target.value })}
          placeholder="Name"
          value={draft.name}
        />
        <input
          className="rounded-lg border border-slate-300 px-3 py-2.5"
          onChange={(event) =>
            onChange({ ...draft, slug: event.target.value.toLowerCase() })
          }
          placeholder="Slug"
          value={draft.slug}
        />
        {kind === "category" ? (
          <input
            className="rounded-lg border border-slate-300 px-3 py-2.5"
            onChange={(event) =>
              onChange({ ...draft, description: event.target.value })
            }
            placeholder="Description"
            value={draft.description}
          />
        ) : (
          <input
            className="rounded-lg border border-slate-300 px-3 py-2.5"
            onChange={(event) =>
              onChange({ ...draft, province: event.target.value })
            }
            placeholder="Province"
            value={draft.province}
          />
        )}
        <button
          className="rounded-xl bg-orange-500 px-4 py-2.5 font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:opacity-60"
          disabled={busy || !draft.name || !draft.slug || (kind === "city" && !draft.province)}
          onClick={onSubmit}
          type="button"
        >
          {busy ? "Adding..." : `Add ${kind}`}
        </button>
      </div>
    </div>
  );
}

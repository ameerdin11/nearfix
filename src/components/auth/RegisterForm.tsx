"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { registerSchema, type RegisterInput } from "@/validators/auth";

type RegistrationResponse = {
  data: { user: { role: "customer" | "provider" } } | null;
  error: {
    code?: string;
    message?: string;
    details?: { field: string; message: string }[];
  } | null;
};

type AccountRole = "customer" | "provider";

export default function RegisterForm({ role }: { role: AccountRole }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      city: "",
      password: "",
      confirmPassword: "",
      role,
    },
  });

  async function onSubmit(values: RegisterInput) {
    setFormError(null);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = (await response.json()) as RegistrationResponse;

      if (!response.ok || !result.data) {
        for (const detail of result.error?.details ?? []) {
          if (
            detail.field === "name" ||
            detail.field === "email" ||
            detail.field === "phone" ||
            detail.field === "city" ||
            detail.field === "password" ||
            detail.field === "confirmPassword"
          ) {
            setError(detail.field, { type: "server", message: detail.message });
          }
        }
        if (result.error?.code === "EMAIL_TAKEN") {
          setError("email", {
            type: "server",
            message: result.error.message ?? "An account with this email already exists.",
          });
        }
        setFormError(result.error?.message ?? "Registration could not be completed.");
        return;
      }

      const signInResult = await signIn("credentials", {
        email: values.email,
        password: values.password,
        callbackUrl: "/dashboard",
        redirect: false,
      });

      if (!signInResult || signInResult.error) {
        setFormError("Your account was created, but automatic sign in failed. Please sign in.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setFormError("Unable to register right now. Please try again.");
    }
  }

  return (
    <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      <input type="hidden" {...register("role")} />

      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="register-name">
          Full name
        </label>
        <input
          {...register("name")}
          autoComplete="name"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          id="register-name"
        />
        {errors.name && <p className="mt-1 text-sm text-red-700">{errors.name.message}</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="register-email">
          Email
        </label>
        <input
          {...register("email")}
          autoComplete="email"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          id="register-email"
          type="email"
        />
        {errors.email && <p className="mt-1 text-sm text-red-700">{errors.email.message}</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="register-phone">
          Phone
        </label>
        <input
          {...register("phone")}
          autoComplete="tel"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          id="register-phone"
          type="tel"
        />
        {errors.phone && <p className="mt-1 text-sm text-red-700">{errors.phone.message}</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="register-city">
          City
        </label>
        <input
          {...register("city")}
          autoComplete="address-level2"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          id="register-city"
        />
        {errors.city && <p className="mt-1 text-sm text-red-700">{errors.city.message}</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="register-password">
          Password
        </label>
        <input
          {...register("password")}
          autoComplete="new-password"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          id="register-password"
          type="password"
        />
        {errors.password && (
          <p className="mt-1 text-sm text-red-700">{errors.password.message}</p>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="register-confirm-password">
          Confirm password
        </label>
        <input
          {...register("confirmPassword")}
          autoComplete="new-password"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          id="register-confirm-password"
          type="password"
        />
        {errors.confirmPassword && (
          <p className="mt-1 text-sm text-red-700">{errors.confirmPassword.message}</p>
        )}
      </div>

      {formError && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {formError}
        </p>
      )}

      <button
        className="w-full rounded-xl bg-orange-500 px-4 py-3 font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}

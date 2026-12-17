"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { loginSchema, type LoginInput } from "@/validators/auth";

type AccountRole = "customer" | "provider" | "admin";

type ApiResult = {
  data: { valid: boolean } | null;
  error: {
    message: string;
    details?: { field: string; message: string }[];
  } | null;
};

export default function LoginForm({ role }: { role: AccountRole }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    setFormError(null);

    try {
      const verificationResponse = await fetch(
        role === "admin" ? "/api/auth/verify-admin" : "/api/auth/verify-role",
        {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            role === "admin" ? values : { ...values, role },
          ),
        },
      );
      const verification = (await verificationResponse.json()) as ApiResult;

      if (!verificationResponse.ok || !verification.data) {
        if (verification.error?.details) {
          for (const detail of verification.error.details) {
            if (detail.field === "email" || detail.field === "password") {
              setError(detail.field, {
                type: "server",
                message: detail.message,
              });
            }
          }
        }
        setFormError(verification.error?.message ?? "Invalid email or password.");
        return;
      }

      const result = await signIn("credentials", {
        ...values,
        callbackUrl: role === "admin" ? "/dashboard/admin" : "/dashboard",
        redirect: false,
      });

      if (!result || result.error) {
        setFormError("Invalid email or password.");
        return;
      }

      router.replace(role === "admin" ? "/dashboard/admin" : "/dashboard");
      router.refresh();
    } catch {
      setFormError("Unable to sign in right now. Please try again.");
    }
  }

  return (
    <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="login-email">
          Email
        </label>
        <input
          {...register("email")}
          autoComplete="email"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          id="login-email"
          type="email"
        />
        {errors.email && (
          <p className="mt-1 text-sm text-red-700">{errors.email.message}</p>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="login-password">
          Password
        </label>
        <input
          {...register("password")}
          autoComplete="current-password"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          id="login-password"
          type="password"
        />
        {errors.password && (
          <p className="mt-1 text-sm text-red-700">{errors.password.message}</p>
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
        {isSubmitting ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}

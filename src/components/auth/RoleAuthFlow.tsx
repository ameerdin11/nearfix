"use client";

import { useState } from "react";
import Brand from "@/components/Brand";
import LoginForm from "@/components/auth/LoginForm";
import RegisterForm from "@/components/auth/RegisterForm";

type AccountRole = "customer" | "provider";
type AuthTab = "login" | "register";

const roleOptions: {
  role: AccountRole;
  title: string;
  description: string;
}[] = [
  {
    role: "customer",
    title: "Customer",
    description: "Find and book local services",
  },
  {
    role: "provider",
    title: "Provider",
    description: "List your services and get work",
  },
];

export default function RoleAuthFlow({ initialTab }: { initialTab: AuthTab }) {
  const [selectedRole, setSelectedRole] = useState<AccountRole | null>(null);
  const [activeTab, setActiveTab] = useState(initialTab);

  return (
    <main className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-orange-50 px-4 py-10 sm:flex sm:items-center sm:py-12">
      <section className="mx-auto w-full max-w-2xl rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-[0_24px_70px_-38px_rgba(15,23,42,0.3)] backdrop-blur sm:p-9">
        <Brand />

        <header className="mt-7">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-700">
            Join NearFix
          </p>
          <h1 className="mt-2 text-2xl font-bold">
            {selectedRole
              ? selectedRole === "customer"
                ? "Continue as a Customer"
                : "Continue as a Provider"
              : "How will you use NearFix?"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {selectedRole
              ? "Choose an option below to continue."
              : "Choose the account type that best describes you."}
          </p>
        </header>

        {!selectedRole ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {roleOptions.map((option) => (
              <button
                aria-label={`${option.title}: ${option.description}`}
                className="rounded-2xl border border-slate-200 p-5 text-left transition hover:-translate-y-0.5 hover:border-orange-300 hover:bg-orange-50/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 sm:p-6"
                key={option.role}
                onClick={() => setSelectedRole(option.role)}
                type="button"
              >
                <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
                  {option.role === "customer" ? (
                    <svg aria-hidden="true" fill="none" height="24" viewBox="0 0 24 24" width="24">
                      <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 21a7.5 7.5 0 0 1 15 0" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" fill="none" height="24" viewBox="0 0 24 24" width="24">
                      <path d="m14.7 6.3 3-3 3 3-3 3M13 8l3 3-8.8 8.8a2.1 2.1 0 0 1-3-3L13 8Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                    </svg>
                  )}
                </span>
                <span className="block text-lg font-bold text-slate-950">{option.title}</span>
                <span className="mt-1 block text-sm text-slate-600">
                  {option.description}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <button
              className="mt-5 text-sm font-semibold text-orange-700 hover:underline"
              onClick={() => setSelectedRole(null)}
              type="button"
            >
              &larr; Change account type
            </button>

            <div
              aria-label="Authentication options"
              className="mt-6 grid grid-cols-2 border-b border-slate-200"
              role="tablist"
            >
              {([
                ["login", "Sign in"],
                ["register", "Create account"],
              ] as const).map(([tab, label]) => (
                <button
                  aria-selected={activeTab === tab}
                  className={`border-b-2 px-3 py-3 text-sm font-semibold ${
                    activeTab === tab
                      ? "border-orange-500 text-orange-700"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  role="tab"
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === "login" ? (
              <LoginForm key={`login-${selectedRole}`} role={selectedRole} />
            ) : (
              <RegisterForm key={`register-${selectedRole}`} role={selectedRole} />
            )}
          </>
        )}
      </section>
    </main>
  );
}

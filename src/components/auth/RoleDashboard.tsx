import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Brand from "@/components/Brand";
import { authOptions } from "@/lib/auth";
import { isUserRole } from "@/types/auth";
import SignOutButton from "./SignOutButton";

type DashboardRole = "customer" | "provider";

const dashboardTitles: Record<DashboardRole, string> = {
  customer: "Customer dashboard",
  provider: "Provider dashboard",
};

export default async function RoleDashboard({ role }: { role: DashboardRole }) {
  const session = await getServerSession(authOptions);

  if (!session?.user || !isUserRole(session.user.role)) {
    redirect("/login");
  }

  if (session.user.role !== role) {
    redirect(`/dashboard/${session.user.role}`);
  }

  return (
    <main className="min-h-screen bg-[#f4f9fb] px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between gap-4">
          <Brand />
          <SignOutButton />
        </header>
        <section className="mt-10 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm sm:mt-14">
          <div className="h-1.5 bg-gradient-to-r from-orange-400 via-orange-500 to-amber-300" />
          <div className="p-6 sm:p-10">
            <p className="inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-orange-700">
              Signed in as {session.user.role}
            </p>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              {dashboardTitles[role]}
            </h1>
            <p className="mt-3 text-slate-600">
              Welcome, {session.user.name ?? session.user.email}. Your dashboard is ready.
            </p>
          </div>
        </section>
        <section className="mt-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-orange-50 text-lg text-orange-600">
            {role === "customer" ? "⌕" : "↗"}
          </div>
          <h2 className="mt-5 text-xl font-bold tracking-tight text-slate-950">
            {role === "customer" ? "Find a service" : "Set up your provider profile"}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {role === "customer"
              ? "Browse local professionals and find the right help for your needs."
              : "Add your services, pricing, service area, and availability so customers can find you."}
          </p>
          <Link
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600"
            href={role === "customer" ? "/search" : "/provider/profile"}
          >
            {role === "customer" ? "Explore services" : "Complete profile"}
          </Link>
        </section>
      </div>
    </main>
  );
}

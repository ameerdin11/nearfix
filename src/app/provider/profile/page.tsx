import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import Brand from "@/components/Brand";
import ProviderProfileForm from "@/components/provider/ProviderProfileForm";
import { authOptions } from "@/lib/auth";
import { isUserRole } from "@/types/auth";

export default async function ProviderProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !isUserRole(session.user.role)) {
    redirect("/login");
  }
  if (session.user.role !== "provider") {
    redirect(`/dashboard/${session.user.role}`);
  }

  return (
    <main className="min-h-screen px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <Brand />
          <Link className="text-sm font-semibold text-orange-700 hover:underline" href="/dashboard/provider">
            Back to dashboard
          </Link>
        </div>
        <header className="mb-8 mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-700">
            Provider setup
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">Your service profile</h1>
          <p className="mt-2 text-slate-600">
            Complete your profile so customers can learn about your services.
          </p>
        </header>
        <ProviderProfileForm />
      </div>
    </main>
  );
}

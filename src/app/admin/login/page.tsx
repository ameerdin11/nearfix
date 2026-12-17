import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import Brand from "@/components/Brand";
import LoginForm from "@/components/auth/LoginForm";
import { authOptions } from "@/lib/auth";
import { isUserRole } from "@/types/auth";

export default async function AdminLoginPage() {
  const session = await getServerSession(authOptions);
  if (session?.user && isUserRole(session.user.role)) {
    redirect(`/dashboard/${session.user.role}`);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-50 via-white to-orange-50 px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_24px_70px_-38px_rgba(15,23,42,0.3)] sm:p-8">
        <Brand />
        <h1 className="mt-6 text-2xl font-bold">Administrator sign in</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in with the administrator account configured for this application.
        </p>
        <LoginForm role="admin" />
        <p className="mt-6 text-center text-sm text-slate-600">
          Not an administrator?{" "}
          <Link className="font-semibold text-orange-700 hover:underline" href="/login">
            Customer or Provider sign in
          </Link>
        </p>
      </section>
    </main>
  );
}

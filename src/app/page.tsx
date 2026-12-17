import Link from "next/link";
import Brand from "@/components/Brand";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#f4f9fb]">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <Link className="transition hover:text-orange-600" href="/search">
              Find a service
            </Link>
            <a className="transition hover:text-orange-600" href="#how-it-works">
              How it works
            </a>
            <a className="transition hover:text-orange-600" href="#for-providers">
              For providers
            </a>
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <Link
              className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              href="/login"
            >
              Sign in
            </Link>
            <Link
              className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600"
              href="/register"
            >
              Get started
            </Link>
          </div>
          <details className="relative md:hidden">
            <summary
              aria-label="Open navigation menu"
              className="flex size-10 cursor-pointer list-none items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden"
            >
              <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 24 24" width="20">
                <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
              </svg>
            </summary>
            <nav className="absolute right-0 top-12 grid w-56 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <Link className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-50" href="/search">Find a service</Link>
              <a className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-50" href="#how-it-works">How it works</a>
              <a className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-50" href="#for-providers">For providers</a>
              <Link className="rounded-xl px-3 py-2.5 text-sm font-semibold text-orange-700 hover:bg-orange-50" href="/login">Sign in</Link>
            </nav>
          </details>
        </div>
      </header>

      <section className="relative isolate overflow-hidden px-4 pb-20 pt-16 sm:px-6 sm:pb-24 sm:pt-24">
        <div aria-hidden="true" className="absolute -left-36 top-0 -z-10 size-96 rounded-full bg-sky-100/70 blur-3xl" />
        <div aria-hidden="true" className="absolute -right-36 top-24 -z-10 size-96 rounded-full bg-orange-100/70 blur-3xl" />
        <div className="mx-auto max-w-5xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-orange-700 shadow-sm">
            <span className="size-2 rounded-full bg-orange-500" />
            Local help, made simple
          </p>
          <h1 className="mx-auto mt-7 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-6xl">
            Your one-stop solution for{" "}
            <span className="text-orange-500">local services.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            Discover trusted professionals nearby, book with confidence, and get
            everyday jobs done without the guesswork.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-sm text-slate-600">
            <span className="rounded-full border border-slate-200 bg-white/80 px-4 py-2">Serving Sindh and beyond</span>
            <span className="rounded-full border border-slate-200 bg-white/80 px-4 py-2">Verified local professionals</span>
            <span className="rounded-full border border-slate-200 bg-white/80 px-4 py-2">Simple, secure bookings</span>
          </div>
        </div>

        <div className="mx-auto mt-14 grid max-w-5xl gap-5 md:grid-cols-2">
          <article className="group rounded-3xl border border-slate-200/80 bg-white p-7 shadow-[0_16px_50px_-28px_rgba(15,23,42,0.22)] transition hover:-translate-y-1 hover:shadow-[0_24px_60px_-28px_rgba(15,23,42,0.28)] sm:p-9">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
              <svg aria-hidden="true" fill="none" height="26" viewBox="0 0 24 24" width="26">
                <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 21a7.5 7.5 0 0 1 15 0" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
              </svg>
            </div>
            <p className="mt-7 text-xs font-bold uppercase tracking-[0.16em] text-orange-700">For customers</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Find help you can trust.</h2>
            <p className="mt-3 min-h-12 text-sm leading-6 text-slate-600">
              Find and book reliable local professionals for the work that matters at home.
            </p>
            <Link
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3.5 text-sm font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
              href="/search"
            >
              Find services
              <span aria-hidden="true">→</span>
            </Link>
          </article>

          <article className="group rounded-3xl border border-slate-200/80 bg-white p-7 shadow-[0_16px_50px_-28px_rgba(15,23,42,0.22)] transition hover:-translate-y-1 hover:shadow-[0_24px_60px_-28px_rgba(15,23,42,0.28)] sm:p-9" id="for-providers">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
              <svg aria-hidden="true" fill="none" height="26" viewBox="0 0 24 24" width="26">
                <path d="m14.7 6.3 3-3 3 3-3 3M13 8l3 3-8.8 8.8a2.1 2.1 0 0 1-3-3L13 8ZM4 4l3 3M3 9l2 2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
              </svg>
            </div>
            <p className="mt-7 text-xs font-bold uppercase tracking-[0.16em] text-orange-700">For service providers</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Grow your local business.</h2>
            <p className="mt-3 min-h-12 text-sm leading-6 text-slate-600">
              Showcase your skills, connect with nearby customers, and build a reputation.
            </p>
            <Link
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-5 py-3.5 text-sm font-bold text-orange-700 transition hover:border-orange-300 hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
              href="/login"
            >
              Provider portal
              <span aria-hidden="true">→</span>
            </Link>
          </article>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white px-4 py-14 sm:px-6" id="how-it-works">
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-700">A better way to get things done</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Local services, without the hassle.</h2>
          </div>
          <div className="mt-9 grid gap-4 sm:grid-cols-3">
            {[
              ["01", "Search nearby", "Browse service professionals in your city."],
              ["02", "Compare confidently", "Review skills, experience, and starting prices."],
              ["03", "Book directly", "Send a request and coordinate with your provider."],
            ].map(([number, title, description]) => (
              <article className="rounded-2xl bg-slate-50 p-5" key={number}>
                <span className="text-sm font-extrabold text-orange-500">{number}</span>
                <h3 className="mt-3 font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="px-4 py-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} NearFix · Trusted local services across Pakistan
      </footer>
    </main>
  );
}

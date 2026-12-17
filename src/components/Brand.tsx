import Link from "next/link";

export default function Brand() {
  return (
    <Link
      aria-label="NearFix home"
      className="inline-flex items-center gap-2.5 rounded-lg"
      href="/"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-orange-500 text-sm font-black text-white shadow-sm shadow-orange-200">
        N
      </span>
      <span className="text-xl font-extrabold tracking-tight text-slate-900">
        Near<span className="text-orange-500">Fix</span>
      </span>
    </Link>
  );
}

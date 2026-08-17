import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-navy flex items-center justify-center p-6">
      <div className="text-center max-w-sm animate-fade-in-up">
        <p className="font-mono text-6xl font-bold text-emerald/20 select-none">
          404
        </p>
        <h1 className="font-heading text-xl font-bold text-text-primary mt-2">
          Page not found
        </h1>
        <p className="text-sm text-text-secondary mt-2">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 mt-6 px-4 py-2 rounded-lg bg-emerald hover:bg-emerald/90 active:bg-emerald/80 text-navy text-sm font-semibold transition-all duration-150 active:scale-[0.97]"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}

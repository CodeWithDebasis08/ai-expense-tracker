"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-xl border border-alert/20 bg-alert/5 p-8 text-center animate-fade-in-up">
      <div className="h-12 w-12 rounded-full bg-alert/10 border border-alert/20 flex items-center justify-center mx-auto mb-4">
        <svg
          className="h-6 w-6 text-alert"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126Z"
          />
        </svg>
      </div>
      <h3 className="font-heading text-base font-semibold text-text-primary">
        Something went wrong
      </h3>
      <p className="text-sm text-text-secondary mt-1">
        {error.message || "An unexpected error occurred."}
      </p>
      {error.digest && (
        <p className="font-mono text-xs text-text-secondary/60 mt-2">
          Error: {error.digest}
        </p>
      )}
      <button
        onClick={reset}
        className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-emerald hover:bg-emerald/90 active:bg-emerald/80 text-navy text-sm font-semibold transition-all duration-150 active:scale-[0.97]"
      >
        Try again
      </button>
    </div>
  );
}

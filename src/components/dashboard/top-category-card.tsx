"use client";

import { cn } from "@/lib/utils";

interface TopCategoryCardProps {
  label: string;
  value: string;
  delay?: number;
  className?: string;
}

export function TopCategoryCard({
  label,
  value,
  delay = 0,
  className,
}: TopCategoryCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-navy-border bg-navy-light p-5 card-hover stagger-in",
        className
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
        {label}
      </p>
      <p className="font-heading text-lg font-semibold text-text-primary mt-2">
        {value}
      </p>
    </div>
  );
}

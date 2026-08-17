"use client";

import { useCountUp } from "./use-count-up";
import { Sparkline } from "./sparkline";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  trend?: number[];
  trendColor?: string;
  positive?: boolean;
  delay?: number;
  className?: string;
}

function formatMetricValue(value: number, prefix: string, suffix: string, decimals: number): string {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const sign = value < 0 ? "-" : "";
  return `${sign}${prefix}${formatted}${suffix}`;
}

export function MetricCard({
  label,
  value,
  prefix = "$",
  suffix = "",
  decimals = 2,
  trend,
  trendColor,
  positive,
  delay = 0,
  className,
}: MetricCardProps) {
  const animatedValue = useCountUp(Math.abs(value), 900, delay + 100);
  const displayValue = formatMetricValue(
    value < 0 ? -animatedValue : animatedValue,
    prefix,
    suffix,
    decimals
  );

  return (
    <div
      className={cn(
        "rounded-xl border border-navy-border bg-navy-light p-5 card-hover stagger-in",
        className
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
          {label}
        </p>
        {trend && trend.length >= 2 && (
          <Sparkline
            data={trend}
            color={trendColor ?? (value >= 0 ? "#3FA772" : "#D95F5F")}
            height={28}
          />
        )}
      </div>
      <p
        className={cn(
          "font-mono text-2xl font-semibold mt-2",
          positive === true
            ? "text-emerald"
            : positive === false
              ? "text-alert"
              : "text-text-primary"
        )}
      >
        {displayValue}
      </p>
    </div>
  );
}

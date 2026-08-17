"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import { generateInsight } from "./actions";

function previousMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, "0")}`;
}

interface InsightsCardProps {
  currentMonth: string;
  className?: string;
}

export function InsightsCard({ currentMonth, className }: InsightsCardProps) {
  const [cache, setCache] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(0);

  const fetchInsight = useCallback(
    async (month: string) => {
      if (cache.has(month)) return;

      const reqId = ++abortRef.current;
      setLoading(true);

      try {
        const res = await generateInsight(month, previousMonth(month));
        if (reqId !== abortRef.current) return;
        if (res.insight) {
          setCache((prev) => new Map(prev).set(month, res.insight));
        }
      } catch {
        // silently fail — card just stays empty
      } finally {
        if (reqId === abortRef.current) setLoading(false);
      }
    },
    [cache]
  );

  useEffect(() => {
    fetchInsight(currentMonth);
  }, [currentMonth, fetchInsight]);

  const insight = cache.get(currentMonth);

  return (
    <div
      className={cn(
        "rounded-xl border bg-navy-light p-5 stagger-in",
        insight ? "border-brass/25" : "border-navy-border",
        className
      )}
      style={{ animationDelay: "240ms" }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="h-7 w-7 rounded-lg bg-brass/10 border border-brass/20 flex items-center justify-center shrink-0">
          <Lightbulb className="h-3.5 w-3.5 text-brass" />
        </div>
        <h3 className="text-xs font-medium text-brass uppercase tracking-wider">
          Insights
        </h3>
      </div>

      {loading && !insight ? (
        <div className="space-y-2.5">
          <div className="h-3.5 w-full rounded bg-navy-border/40 animate-pulse" />
          <div className="h-3.5 w-11/12 rounded bg-navy-border/40 animate-pulse" style={{ animationDelay: "150ms" }} />
          <div className="h-3.5 w-3/4 rounded bg-navy-border/40 animate-pulse" style={{ animationDelay: "300ms" }} />
        </div>
      ) : insight ? (
        <p className="text-sm text-text-primary/90 leading-relaxed">
          {insight}
        </p>
      ) : (
        <p className="text-sm text-text-secondary">
          Upload transactions to see spending insights.
        </p>
      )}
    </div>
  );
}

"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { cn } from "@/lib/utils";

const TONAL_PALETTE = [
  "#3FA772",
  "#2D8A5C",
  "#5BBF8A",
  "#C9A227",
  "#8B93A7",
  "#4A7A68",
  "#3A6B58",
  "#6B9E7A",
  "#9B8B5A",
  "#5A7A8A",
];

interface CategoryData {
  name: string;
  total: number;
  count: number;
}

interface CategoryChartProps {
  data: CategoryData[];
  className?: string;
}

function formatCents(cents: number): string {
  return `$${(Math.abs(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  return (
    <div className="rounded-lg border border-navy-border bg-navy-light px-3 py-2 shadow-lg shadow-black/30">
      <p className="text-xs font-medium text-text-primary">{data.name}</p>
      <p className="font-mono text-xs text-text-secondary mt-0.5">
        {formatCents(data.total)} <span className="text-text-secondary/60">({data.count} txns)</span>
      </p>
    </div>
  );
}

export function CategoryChart({ data, className }: CategoryChartProps) {
  if (!data || data.length === 0) {
    return (
      <div
        className={cn(
          "rounded-xl border border-navy-border bg-navy-light p-5 stagger-in",
          className
        )}
        style={{ animationDelay: "350ms" }}
      >
        <h3 className="font-heading text-base font-semibold text-text-primary mb-4">
          Spending by Category
        </h3>
        <div className="h-64 flex items-center justify-center border border-dashed border-navy-border rounded-lg">
          <p className="text-sm text-text-secondary">No spending data for this month</p>
        </div>
      </div>
    );
  }

  const totalSpend = data.reduce((sum, d) => sum + d.total, 0);

  return (
    <div
      className={cn(
        "rounded-xl border border-navy-border bg-navy-light p-5 stagger-in",
        className
      )}
      style={{ animationDelay: "350ms" }}
    >
      <h3 className="font-heading text-base font-semibold text-text-primary mb-4">
        Spending by Category
      </h3>
      <div className="flex flex-col items-center gap-6">
        <div className="relative w-40 h-40 sm:w-48 sm:h-48 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={2}
                dataKey="total"
                stroke="none"
                isAnimationActive={true}
                animationDuration={800}
                animationEasing="ease-out"
              >
                {data.map((_, i) => (
                  <Cell
                    key={i}
                    fill={TONAL_PALETTE[i % TONAL_PALETTE.length]}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <p className="font-mono text-lg font-semibold text-text-primary">
              {formatCents(totalSpend)}
            </p>
            <p className="text-[10px] text-text-secondary uppercase tracking-wider">
              Total
            </p>
          </div>
        </div>
        <div className="flex-1 space-y-2 min-w-0 w-full">
          {data.map((item, i) => {
            const pct = totalSpend > 0 ? ((item.total / totalSpend) * 100).toFixed(1) : "0";
            return (
              <div key={item.name} className="flex items-center gap-3 min-w-0">
                <div
                  className="h-2.5 w-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: TONAL_PALETTE[i % TONAL_PALETTE.length] }}
                />
                <span className="text-sm text-text-primary truncate flex-1">
                  {item.name}
                </span>
                <span className="font-mono text-xs text-text-secondary shrink-0">
                  {pct}%
                </span>
                <span className="font-mono text-xs text-text-secondary shrink-0">
                  {formatCents(item.total)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

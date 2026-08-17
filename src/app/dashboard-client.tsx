"use client";

import { useState } from "react";
import { MetricCard } from "@/components/dashboard/metric-card";
import { TopCategoryCard } from "@/components/dashboard/top-category-card";
import { CategoryChart } from "@/components/dashboard/category-chart";
import { MonthSelector } from "@/components/dashboard/month-selector";
import { TransactionList } from "@/components/dashboard/transaction-list";
import { InsightsCard } from "@/components/dashboard/insights-card";
import { Upload } from "lucide-react";
import Link from "next/link";

interface DashboardClientProps {
  currentMonth: string;
  months: { label: string; value: string }[];
  spending: number;
  topCategory: string;
  momChange: number;
  sparkData: number[];
  categoryData: { name: string; total: number; count: number }[];
  transactions: {
    id: string;
    date: string;
    description: string;
    amount: number;
    categoryId: string | null;
    categoryName: string | null;
  }[];
  categories: { id: string; name: string }[];
}

export function DashboardClient({
  currentMonth,
  months,
  spending,
  topCategory,
  momChange,
  sparkData,
  categoryData,
  transactions,
  categories,
}: DashboardClientProps) {
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const isCurrentMonth = selectedMonth === currentMonth;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold text-text-primary">
            Dashboard
          </h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Financial overview at a glance
          </p>
        </div>
        <MonthSelector
          months={months}
          selected={selectedMonth}
          onChange={setSelectedMonth}
        />
      </div>

      {/* Metric cards row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          label="Spent this month"
          value={spending}
          trend={sparkData}
          positive={false}
          delay={0}
        />
        <TopCategoryCard
          label="Top category"
          value={topCategory}
          delay={80}
        />
        <MetricCard
          label="Month-over-month"
          value={momChange}
          prefix=""
          suffix="%"
          decimals={1}
          positive={momChange <= 0}
          trend={sparkData}
          trendColor={momChange <= 0 ? "#3FA772" : "#D95F5F"}
          delay={160}
        />
      </div>

      {/* Insights */}
      <InsightsCard currentMonth={selectedMonth} />

      {/* Empty state */}
      {isCurrentMonth && categoryData.length === 0 && transactions.length === 0 ? (
        <div
          className="rounded-xl border border-dashed border-navy-border bg-navy-light/30 p-12 text-center stagger-in"
          style={{ animationDelay: "300ms" }}
        >
          <div className="h-12 w-12 rounded-full bg-emerald/10 border border-emerald/20 flex items-center justify-center mx-auto mb-4">
            <Upload className="h-5 w-5 text-emerald" />
          </div>
          <h3 className="font-heading text-base font-semibold text-text-primary">
            No data yet
          </h3>
          <p className="text-sm text-text-secondary mt-1 max-w-sm mx-auto">
            Upload a CSV of your bank transactions to see your spending
            breakdown and analytics.
          </p>
          <Link
            href="/upload"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-emerald hover:bg-emerald/90 text-navy text-sm font-semibold transition-colors"
          >
            <Upload className="h-4 w-4" />
            Upload transactions
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <CategoryChart data={categoryData} className="lg:col-span-1" />
          <TransactionList
            transactions={transactions}
            categories={categories}
            className="lg:col-span-2"
          />
        </div>
      )}
    </div>
  );
}

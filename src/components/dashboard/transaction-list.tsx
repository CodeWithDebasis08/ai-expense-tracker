"use client";

import { useState, useMemo, useTransition } from "react";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { updateTransactionCategory } from "./actions";

interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  categoryId: string | null;
  categoryName: string | null;
}

interface Category {
  id: string;
  name: string;
}

interface TransactionListProps {
  transactions: Transaction[];
  categories: Category[];
  className?: string;
}

type SortField = "date" | "amount" | "description";
type SortDir = "asc" | "desc";

function formatCents(cents: number): string {
  const abs = Math.abs(cents);
  const formatted = (abs / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return cents < 0 ? `-$${formatted}` : `$${formatted}`;
}

function formatDate(d: string): string {
  const date = new Date(d);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

const TAG_COLORS: Record<string, string> = {
  Food: "bg-emerald/15 text-emerald border-emerald/25",
  Rent: "bg-brass/15 text-brass border-brass/25",
  Transport: "bg-[#5BBF8A]/15 text-[#5BBF8A] border-[#5BBF8A]/25",
  Subscriptions: "bg-[#C9A227]/15 text-[#C9A227] border-[#C9A227]/25",
  Shopping: "bg-[#8B93A7]/15 text-[#8B93A7] border-[#8B93A7]/25",
  Utilities: "bg-[#4A7A68]/15 text-[#4A7A68] border-[#4A7A68]/25",
  Entertainment: "bg-[#6B9E7A]/15 text-[#6B9E7A] border-[#6B9E7A]/25",
  Health: "bg-alert/15 text-alert border-alert/25",
  Income: "bg-emerald/20 text-emerald border-emerald/30",
  Other: "bg-navy-border/50 text-text-secondary border-navy-border",
};

function CategoryTag({
  transactionId,
  categoryName,
  categoryId,
  categories,
  onCategoryUpdate,
}: {
  transactionId: string;
  categoryName: string | null;
  categoryId: string | null;
  categories: Category[];
  onCategoryUpdate: (txId: string, newCategoryId: string, newName: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const colorClass =
    TAG_COLORS[categoryName ?? ""] ?? TAG_COLORS.Other;

  const handleSelect = (cat: Category) => {
    setOpen(false);
    startTransition(async () => {
      await updateTransactionCategory(transactionId, cat.id);
      onCategoryUpdate(transactionId, cat.id, cat.name);
    });
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        disabled={isPending}
        className={cn(
          "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors hover:opacity-80",
          colorClass,
          isPending && "opacity-50"
        )}
      >
        {isPending ? "..." : categoryName ?? "Uncategorized"}
        <ChevronDown className="h-3 w-3 opacity-60" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 top-full z-50 mt-1 w-44 rounded-xl border border-navy-border bg-navy-light shadow-xl shadow-black/30 py-1 animate-fade-in-up overflow-hidden max-h-64 overflow-y-auto">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleSelect(cat)}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors hover:bg-navy-border/40",
                  cat.id === categoryId
                    ? "text-emerald bg-emerald/5"
                    : "text-text-primary"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-2 w-2 rounded-sm shrink-0",
                    TAG_COLORS[cat.name] ? "" : "bg-navy-border",
                  )}
                  style={
                    TAG_COLORS[cat.name]
                      ? undefined
                      : undefined
                  }
                />
                <span className="flex-1 truncate">{cat.name}</span>
                {cat.id === categoryId && (
                  <Check className="h-3 w-3 text-emerald shrink-0" />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function TransactionList({
  transactions,
  categories,
  className,
}: TransactionListProps) {
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [localTx, setLocalTx] = useState(transactions);

  const handleCategoryUpdate = (txId: string, newCategoryId: string, newName: string) => {
    setLocalTx((prev) =>
      prev.map((tx) =>
        tx.id === txId
          ? { ...tx, categoryId: newCategoryId, categoryName: newName }
          : tx
      )
    );
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir(field === "date" ? "desc" : "asc");
    }
  };

  const filtered = useMemo(() => {
    let result = [...localTx];

    if (filterCategory !== "all") {
      result = result.filter((tx) => tx.categoryId === filterCategory);
    }

    result.sort((a, b) => {
      let cmp = 0;
      if (sortField === "date") {
        cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
      } else if (sortField === "amount") {
        cmp = a.amount - b.amount;
      } else {
        cmp = a.description.localeCompare(b.description);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [localTx, filterCategory, sortField, sortDir]);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field)
      return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    return sortDir === "asc" ? (
      <ArrowUp className="h-3 w-3 text-emerald" />
    ) : (
      <ArrowDown className="h-3 w-3 text-emerald" />
    );
  };

  return (
    <div
      className={cn(
        "rounded-xl border border-navy-border bg-navy-light stagger-in",
        className
      )}
      style={{ animationDelay: "500ms" }}
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-navy-border">
        <h3 className="font-heading text-base font-semibold text-text-primary">
          Transactions
          <span className="text-text-secondary font-normal ml-2 text-xs">
            {filtered.length}
          </span>
        </h3>

        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFilterOpen(!filterOpen)}
            className="text-text-secondary hover:text-text-primary text-xs h-7"
          >
            {filterCategory === "all"
              ? "All categories"
              : categories.find((c) => c.id === filterCategory)?.name ?? "Filter"}
            <ChevronDown className="h-3 w-3 ml-1" />
          </Button>

          {filterOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setFilterOpen(false)}
              />
              <div className="absolute right-0 top-full z-50 mt-1 w-44 rounded-xl border border-navy-border bg-navy-light shadow-xl shadow-black/30 py-1 animate-fade-in-up overflow-hidden max-h-64 overflow-y-auto">
                <button
                  onClick={() => { setFilterCategory("all"); setFilterOpen(false); }}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors hover:bg-navy-border/40",
                    filterCategory === "all"
                      ? "text-emerald bg-emerald/5"
                      : "text-text-primary"
                  )}
                >
                  <span className="flex-1">All categories</span>
                  {filterCategory === "all" && <Check className="h-3 w-3 text-emerald" />}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => { setFilterCategory(cat.id); setFilterOpen(false); }}
                    className={cn(
                      "w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors hover:bg-navy-border/40",
                      filterCategory === cat.id
                        ? "text-emerald bg-emerald/5"
                        : "text-text-primary"
                    )}
                  >
                    <span className="flex-1 truncate">{cat.name}</span>
                    {filterCategory === cat.id && <Check className="h-3 w-3 text-emerald" />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-sm text-text-secondary">No transactions to display</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-navy-border/50">
                  <th className="text-left px-5 py-2.5">
                    <button
                      onClick={() => toggleSort("date")}
                      className="flex items-center gap-1.5 text-xs font-medium text-text-secondary uppercase tracking-wider hover:text-text-primary transition-colors"
                    >
                      Date <SortIcon field="date" />
                    </button>
                  </th>
                  <th className="text-left px-5 py-2.5">
                    <button
                      onClick={() => toggleSort("description")}
                      className="flex items-center gap-1.5 text-xs font-medium text-text-secondary uppercase tracking-wider hover:text-text-primary transition-colors"
                    >
                      Description <SortIcon field="description" />
                    </button>
                  </th>
                  <th className="text-left px-5 py-2.5">Category</th>
                  <th className="text-right px-5 py-2.5">
                    <button
                      onClick={() => toggleSort("amount")}
                      className="flex items-center gap-1.5 text-xs font-medium text-text-secondary uppercase tracking-wider hover:text-text-primary transition-colors ml-auto"
                    >
                      Amount <SortIcon field="amount" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-navy-border/30 last:border-0 hover:bg-navy-border/15 transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-xs text-text-secondary whitespace-nowrap">
                      {formatDate(tx.date)}
                    </td>
                    <td className="px-5 py-3 text-text-primary truncate max-w-[280px]">
                      {tx.description}
                    </td>
                    <td className="px-5 py-3">
                      <CategoryTag
                        transactionId={tx.id}
                        categoryName={tx.categoryName}
                        categoryId={tx.categoryId}
                        categories={categories}
                        onCategoryUpdate={handleCategoryUpdate}
                      />
                    </td>
                    <td
                      className={cn(
                        "px-5 py-3 text-right font-mono text-sm font-medium whitespace-nowrap",
                        tx.amount < 0 ? "text-alert" : "text-emerald"
                      )}
                    >
                      {formatCents(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card layout */}
          <div className="md:hidden divide-y divide-navy-border/30">
            {filtered.map((tx) => (
              <div key={tx.id} className="px-5 py-3.5 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-text-primary truncate">
                      {tx.description}
                    </p>
                    <p className="text-[11px] text-text-secondary font-mono mt-0.5">
                      {formatDate(tx.date)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "font-mono text-sm font-medium shrink-0",
                      tx.amount < 0 ? "text-alert" : "text-emerald"
                    )}
                  >
                    {formatCents(tx.amount)}
                  </span>
                </div>
                <CategoryTag
                  transactionId={tx.id}
                  categoryName={tx.categoryName}
                  categoryId={tx.categoryId}
                  categories={categories}
                  onCategoryUpdate={handleCategoryUpdate}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MonthSelectorProps {
  months: { label: string; value: string }[];
  selected: string;
  onChange: (value: string) => void;
}

export function MonthSelector({
  months,
  selected,
  onChange,
}: MonthSelectorProps) {
  const currentIndex = months.findIndex((m) => m.value === selected);
  const canGoPrev = currentIndex < months.length - 1;
  const canGoNext = currentIndex > 0;

  const goPrev = () => {
    if (canGoPrev) onChange(months[currentIndex + 1].value);
  };
  const goNext = () => {
    if (canGoNext) onChange(months[currentIndex - 1].value);
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={goPrev}
        disabled={!canGoPrev}
        className="text-text-secondary hover:text-text-primary disabled:opacity-30"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="font-heading text-sm font-semibold text-text-primary min-w-[120px] text-center truncate">
        {months[currentIndex]?.label ?? "Select month"}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={goNext}
        disabled={!canGoNext}
        className="text-text-secondary hover:text-text-primary disabled:opacity-30"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

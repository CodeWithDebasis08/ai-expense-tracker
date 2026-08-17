"use client";

import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TopbarProps {
  onMenuToggle?: () => void;
}

export function Topbar({ onMenuToggle }: TopbarProps) {
  return (
    <header className="flex items-center justify-between h-16 px-4 lg:px-6 border-b border-navy-border bg-navy-light/50 backdrop-blur-sm shrink-0">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden text-text-secondary hover:text-text-primary hover:bg-navy-border/50 active:scale-95 transition-all duration-150"
          onClick={onMenuToggle}
          aria-label="Toggle menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <h1 className="font-heading text-lg font-semibold text-text-primary lg:hidden">
          ExpenseAI
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2">
          <span className="text-sm text-text-secondary">Welcome back</span>
          <span className="text-sm font-medium text-text-primary">User</span>
        </div>
        <div className="h-8 w-8 rounded-full bg-emerald/20 border border-emerald/30 flex items-center justify-center transition-all duration-200 hover:bg-emerald/30 hover:border-emerald/40 cursor-default">
          <span className="text-xs font-semibold text-emerald">U</span>
        </div>
      </div>
    </header>
  );
}

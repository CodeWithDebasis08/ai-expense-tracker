"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Settings, Tag, Bell, Globe, User } from "lucide-react";
import { cn } from "@/lib/utils";

const sections = [
  { id: "profile", label: "Profile", description: "Your personal information", icon: User },
  { id: "categories", label: "Categories", description: "Manage expense categories", icon: Tag },
  { id: "notifications", label: "Notifications", description: "Email and push notification settings", icon: Bell },
  { id: "currency", label: "Currency", description: "Set your default currency", icon: Globe },
];

function SettingsToggle({ enabled }: { enabled: boolean }) {
  return (
    <div
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 rounded-full border border-navy-border transition-colors duration-200 cursor-pointer",
        enabled ? "bg-emerald/20 border-emerald/30" : "bg-navy-border/50"
      )}
      role="switch"
      aria-checked={enabled}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
        }
      }}
    >
      <div
        className={cn(
          "pointer-events-none h-4 w-4 rounded-full shadow-sm transition-all duration-200 mt-px",
          enabled
            ? "translate-x-[17px] bg-emerald"
            : "translate-x-px bg-text-secondary/60"
        )}
      />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="font-heading text-2xl font-bold text-text-primary">
            Settings
          </h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Manage your account and preferences
          </p>
        </div>

        <div className="space-y-3">
          {sections.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-navy-border bg-navy-light p-5 card-hover"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-navy-border/30 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 text-text-secondary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-primary">
                      {item.label}
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {item.description}
                    </p>
                  </div>
                </div>
                <SettingsToggle enabled={item.id === "notifications"} />
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}

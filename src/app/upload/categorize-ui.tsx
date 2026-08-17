"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categorizeBatch } from "./categorize-action";

const BATCH_SIZE = 20;

interface CategorizeProgressUIProps {
  batchId: string;
  totalTransactions: number;
  onComplete: () => void;
}

export function CategorizeProgressUI({
  batchId,
  totalTransactions,
  onComplete,
}: CategorizeProgressUIProps) {
  const router = useRouter();
  const [categorized, setCategorized] = useState(0);
  const [total] = useState(totalTransactions);
  const [phase, setPhase] = useState<"starting" | "categorizing" | "done" | "error">("starting");
  const [errorMsg, setErrorMsg] = useState("");
  const [statusText, setStatusText] = useState("Preparing transactions...");
  const offsetRef = useRef(0);
  const startedRef = useRef(false);
  const processNextBatchRef = useRef<(() => Promise<void>) | null>(null);

  const processNextBatch = useCallback(async () => {
    try {
      const result = await categorizeBatch(batchId, offsetRef.current, BATCH_SIZE);

      if (result.error) {
        setPhase("error");
        setErrorMsg(result.error);
        return;
      }

      setCategorized(result.categorized);
      offsetRef.current += BATCH_SIZE;

      if (result.batchDone || result.categorized >= total) {
        setPhase("done");
        setStatusText("All transactions categorized!");
      } else {
        setStatusText(
          `Analyzing batch ${Math.floor(offsetRef.current / BATCH_SIZE)}...`
        );
        // Small delay between batches to feel deliberate, not frantic
        setTimeout(() => {
          void processNextBatchRef.current?.();
        }, 300);
      }
    } catch {
      setPhase("error");
      setErrorMsg("Something went wrong during categorization.");
    }
  }, [batchId, total]);

  useEffect(() => {
    processNextBatchRef.current = processNextBatch;
  }, [processNextBatch]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const timer = setTimeout(() => {
      setPhase("categorizing");
      setStatusText("Analyzing transactions...");
      processNextBatch();
    }, 600);

    return () => clearTimeout(timer);
  }, [processNextBatch]);

  const progressPercent = total > 0 ? Math.round((categorized / total) * 100) : 0;

  return (
    <div className="rounded-xl border border-navy-border bg-navy-light p-8 animate-fade-in-up">
      {phase === "categorizing" || phase === "starting" ? (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Sparkles className="h-6 w-6 text-emerald animate-pulse" />
              <div className="absolute inset-0 h-6 w-6 bg-emerald/20 rounded-full blur-md animate-ping" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-semibold text-text-primary">
                Categorizing transactions
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">{statusText}</p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="space-y-2">
            <div className="h-2 rounded-full bg-navy-border/50 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm text-text-secondary">
                <span className="text-emerald font-semibold">{categorized}</span>
                <span className="mx-1">/</span>
                <span>{total}</span>
              </span>
              <span className="font-mono text-sm text-text-secondary">
                {progressPercent}%
              </span>
            </div>
          </div>

          {/* Animated dots */}
          <div className="flex items-center gap-1.5 justify-center">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-1.5 w-1.5 rounded-full bg-emerald/60"
                style={{
                  animation: `pulse-dot 1.4s ease-in-out ${i * 0.2}s infinite`,
                }}
              />
            ))}
          </div>

          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              className="text-text-secondary hover:text-text-primary active:scale-[0.97] transition-all duration-150"
              onClick={onComplete}
            >
              Skip for now
            </Button>
          </div>
        </div>
      ) : phase === "done" ? (
        <div className="text-center space-y-4">
          <CheckCircle2 className="h-12 w-12 text-emerald mx-auto" />
          <div>
            <h3 className="font-heading text-lg font-semibold text-text-primary">
              Categorization complete
            </h3>
            <p className="text-sm text-text-secondary mt-1">
              All {total} transaction{total !== 1 ? "s" : ""} have been categorized
            </p>
          </div>
          <Button
            size="sm"
            className="bg-emerald hover:bg-emerald/90 active:bg-emerald/80 text-navy font-semibold active:scale-[0.97] transition-all duration-150"
            onClick={() => {
              onComplete();
              router.push("/");
              router.refresh();
            }}
          >
            View dashboard
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        </div>
      ) : (
        <div className="text-center space-y-4">
          <AlertTriangle className="h-12 w-12 text-alert mx-auto" />
          <div>
            <h3 className="font-heading text-lg font-semibold text-text-primary">
              Categorization issue
            </h3>
            <p className="text-sm text-text-secondary mt-1">{errorMsg}</p>
          </div>
          <div className="flex items-center justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              className="border-navy-border text-text-secondary"
              onClick={onComplete}
            >
              Skip for now
            </Button>
            <Button
              size="sm"
              className="bg-emerald hover:bg-emerald/90 active:bg-emerald/80 text-navy font-semibold active:scale-[0.97] transition-all duration-150"
              onClick={() => {
                offsetRef.current = 0;
                setCategorized(0);
                setPhase("categorizing");
                startedRef.current = false;
                processNextBatch();
              }}
            >
              Retry
            </Button>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes pulse-dot {
          0%,
          80%,
          100% {
            opacity: 0.3;
            transform: scale(0.8);
          }
          40% {
            opacity: 1;
            transform: scale(1.2);
          }
        }
      `}</style>
    </div>
  );
}

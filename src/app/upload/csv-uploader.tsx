"use client";

import { useState, useCallback, useRef } from "react";
import Papa from "papaparse";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  parseCsvRows,
  parseDate,
  parseAmount,
  formatAmount,
  formatDate,
  type ParsedRow,
  type ParseError,
} from "@/lib/csv-parser";
import { processUpload } from "./actions";
import { CategorizeProgressUI } from "./categorize-ui";

type UploadState =
  | "idle"
  | "parsing"
  | "preview"
  | "submitting"
  | "success"
  | "categorizing"
  | "done"
  | "error";

export function CsvUploader() {
  const [state, setState] = useState<UploadState>("idle");
  const [dragOver, setDragOver] = useState(false);
  const [filename, setFilename] = useState("");
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [parseErrors, setParseErrors] = useState<ParseError[]>([]);
  const [importedCount, setImportedCount] = useState(0);
  const [batchId, setBatchId] = useState("");
  const [serverError, setServerError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setState("idle");
    setDragOver(false);
    setFilename("");
    setParsedRows([]);
    setParseErrors([]);
    setImportedCount(0);
    setBatchId("");
    setServerError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const processFile = useCallback((file: File) => {
    setServerError("");

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setServerError(`"${file.name}" is not a CSV file. Please upload a .csv file.`);
      setState("error");
      return;
    }

    if (file.size === 0) {
      setServerError("The file is empty. Please choose a file with transaction data.");
      setState("error");
      return;
    }

    setFilename(file.name);
    setState("parsing");

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete(results) {
        const headers = results.meta.fields ?? [];
        const data = results.data as Record<string, string>[];

        if (data.length === 0) {
          setServerError("The file contains no data rows.");
          setState("error");
          return;
        }

        const { rows, errors } = parseCsvRows(headers, data);
        setParsedRows(rows);
        setParseErrors(errors);

        if (rows.length === 0) {
          setState("error");
          setServerError(
            `Could not parse any valid rows. ${errors.length} row(s) failed.`
          );
          return;
        }

        setState("preview");
      },
      error() {
        setServerError("Failed to parse the CSV file. It may be malformed.");
        setState("error");
      },
    });
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handleSubmit = useCallback(async () => {
    setState("submitting");

    const result = await processUpload(filename, parsedRows);

    if (result.success && result.importedCount && result.batchId) {
      setImportedCount(result.importedCount);
      setBatchId(result.batchId);
      setState("done");
    } else {
      setServerError(result.error ?? "Upload failed. Please try again.");
      setState("error");
    }
  }, [filename, parsedRows]);

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Drop zone / idle state */}
      {(state === "idle" || state === "error") && (
        <>
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "rounded-xl border-2 border-dashed p-12 text-center cursor-pointer transition-all duration-200",
              dragOver
                ? "border-emerald bg-emerald/5"
                : "border-navy-border bg-navy-light/50 hover:border-navy-border/80 hover:bg-navy-light/70"
            )}
          >
            <div
              className={cn(
                "h-12 w-12 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors",
                dragOver
                  ? "bg-emerald/15 border border-emerald/30"
                  : "bg-navy-border/30 border border-navy-border/50"
              )}
            >
              <Upload
                className={cn(
                  "h-6 w-6 transition-colors",
                  dragOver ? "text-emerald" : "text-text-secondary"
                )}
              />
            </div>
            <p className="text-sm font-medium text-text-primary">
              Drag & drop your CSV here
            </p>
            <p className="text-xs text-text-secondary mt-1">
              or click to browse files
            </p>
            <div className="mt-4">
              <Button
                variant="outline"
                size="sm"
                className="border-navy-border text-text-secondary hover:text-text-primary hover:bg-navy-border/30 active:scale-[0.97] transition-all duration-150"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                <FileSpreadsheet className="h-4 w-4 mr-1.5" />
                Choose CSV file
              </Button>
            </div>
          </div>

          {state === "error" && serverError && (
            <div className="flex items-start gap-3 rounded-xl border border-alert/20 bg-alert/5 p-4">
              <AlertTriangle className="h-5 w-5 text-alert shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-alert">{serverError}</p>
                {parseErrors.length > 0 && (
                  <div className="mt-3 max-h-48 overflow-y-auto">
                    <p className="text-xs text-text-secondary mb-2">
                      {parseErrors.length} row(s) could not be parsed:
                    </p>
                    <div className="space-y-1">
                      {parseErrors.slice(0, 20).map((err) => (
                        <div
                          key={err.rowIndex}
                          className="text-xs font-mono text-text-secondary/80 flex gap-2"
                        >
                          <span className="text-alert shrink-0">
                            Row {err.rowIndex}:
                          </span>
                          <span className="truncate">{err.reason}</span>
                        </div>
                      ))}
                      {parseErrors.length > 20 && (
                        <p className="text-xs text-text-secondary">
                          ...and {parseErrors.length - 20} more
                        </p>
                      )}
                    </div>
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3 text-text-secondary hover:text-text-primary active:scale-[0.97] transition-all duration-150"
                  onClick={reset}
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                  Try again
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Parsing skeleton */}
      {state === "parsing" && (
        <div className="rounded-xl border border-navy-border bg-navy-light p-8 animate-fade-in-up">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-5 w-5 rounded bg-emerald/20 skeleton" />
            <div className="h-4 w-48 rounded skeleton" />
          </div>
          <div className="space-y-3">
            <div className="flex gap-4">
              <div className="h-3 w-20 rounded skeleton" />
              <div className="h-3 flex-1 rounded skeleton" />
              <div className="h-3 w-24 rounded skeleton" />
            </div>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-4" style={{ animationDelay: `${i * 80}ms` }}>
                <div className="h-3 w-16 rounded skeleton" />
                <div className="h-3 flex-1 rounded skeleton" />
                <div className="h-3 w-20 rounded skeleton" />
              </div>
            ))}
          </div>
          <p className="text-sm text-text-secondary mt-4">
            Parsing {filename}...
          </p>
        </div>
      )}

      {/* Preview table */}
      {state === "preview" && (
        <div className="space-y-4 animate-fade-in-up">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-text-primary">
                Preview — {parsedRows.length} transaction
                {parsedRows.length !== 1 ? "s" : ""} found
              </p>
              {parseErrors.length > 0 && (
                <p className="text-xs text-alert mt-0.5">
                  {parseErrors.length} row(s) skipped (see details below)
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="ghost"
                size="sm"
                className="text-text-secondary hover:text-text-primary active:scale-[0.97] transition-all duration-150"
                onClick={reset}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-emerald hover:bg-emerald/90 active:bg-emerald/80 text-navy font-semibold active:scale-[0.97] transition-all duration-150"
                onClick={handleSubmit}
              >
                Import {parsedRows.length} transaction
                {parsedRows.length !== 1 ? "s" : ""}
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-navy-border bg-navy-light overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-navy-border">
                    <th className="text-left px-4 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">
                      Date
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">
                      Description
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.slice(0, 100).map((row) => {
                    const date = parseDate(row.date);
                    const cents = parseAmount(row.amount);
                    return (
                      <tr
                        key={row.rowIndex}
                        className="border-b border-navy-border/50 last:border-0 hover:bg-navy-border/20 transition-colors"
                      >
                        <td className="px-4 py-2.5 font-mono text-xs text-text-secondary whitespace-nowrap">
                          {date ? formatDate(date) : row.date}
                        </td>
                        <td className="px-4 py-2.5 text-text-primary truncate max-w-[300px]">
                          {row.description}
                        </td>
                        <td
                          className={cn(
                            "px-4 py-2.5 text-right font-mono text-sm font-medium whitespace-nowrap",
                            cents !== null && cents < 0
                              ? "text-alert"
                              : "text-emerald"
                          )}
                        >
                          {cents !== null ? formatAmount(cents) : row.amount}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {parsedRows.length > 100 && (
              <div className="px-4 py-3 border-t border-navy-border text-xs text-text-secondary text-center">
                Showing 100 of {parsedRows.length} transactions
              </div>
            )}
          </div>

          {/* Parse errors detail */}
          {parseErrors.length > 0 && (
            <div className="rounded-xl border border-alert/20 bg-alert/5 p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-4 w-4 text-alert" />
                <p className="text-sm font-medium text-alert">
                  {parseErrors.length} row(s) skipped
                </p>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {parseErrors.slice(0, 15).map((err) => (
                  <div
                    key={err.rowIndex}
                    className="text-xs font-mono text-text-secondary flex gap-2"
                  >
                    <span className="text-alert shrink-0">Row {err.rowIndex}:</span>
                    <span className="truncate">{err.reason}</span>
                  </div>
                ))}
                {parseErrors.length > 15 && (
                  <p className="text-xs text-text-secondary">
                    ...and {parseErrors.length - 15} more
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Submitting skeleton */}
      {state === "submitting" && (
        <div className="rounded-xl border border-navy-border bg-navy-light p-8 animate-fade-in-up">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-5 w-5 rounded bg-emerald/20 skeleton" />
            <div className="h-4 w-56 rounded skeleton" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-4" style={{ animationDelay: `${i * 80}ms` }}>
                <div className="h-3 w-16 rounded skeleton" />
                <div className="h-3 flex-1 rounded skeleton" />
                <div className="h-3 w-20 rounded skeleton" />
              </div>
            ))}
          </div>
          <p className="text-sm text-text-secondary mt-4">
            Importing {parsedRows.length} transaction{parsedRows.length !== 1 ? "s" : ""}...
          </p>
        </div>
      )}

      {/* Upload success — prompt categorization */}
      {state === "success" && (
        <div className="rounded-xl border border-emerald/20 bg-emerald/5 p-8 text-center animate-fade-in-up">
          <CheckCircle2 className="h-12 w-12 text-emerald mx-auto mb-4" />
          <h3 className="font-heading text-lg font-semibold text-text-primary">
            Import complete
          </h3>
          <p className="text-sm text-text-secondary mt-1">
            {importedCount} transaction{importedCount !== 1 ? "s" : ""} imported
            from {filename}
          </p>
          <div className="flex items-center justify-center gap-3 mt-6">
            <Button
              variant="outline"
              size="sm"
              className="border-navy-border text-text-secondary hover:text-text-primary active:scale-[0.97] transition-all duration-150"
              onClick={reset}
            >
              <Upload className="h-4 w-4 mr-1.5" />
              Upload another
            </Button>
            <Button
              size="sm"
              className="bg-emerald hover:bg-emerald/90 active:bg-emerald/80 text-navy font-semibold active:scale-[0.97] transition-all duration-150"
              onClick={() => setState("categorizing")}
            >
              Categorize now
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Categorization in progress */}
      {state === "categorizing" && batchId && (
        <CategorizeProgressUI
          batchId={batchId}
          totalTransactions={importedCount}
          onComplete={() => setState("done")}
        />
      )}

      {/* Done — show final state */}
      {state === "done" && (
        <div className="rounded-xl border border-emerald/20 bg-emerald/5 p-8 text-center animate-fade-in-up">
          <CheckCircle2 className="h-12 w-12 text-emerald mx-auto mb-4" />
          <h3 className="font-heading text-lg font-semibold text-text-primary">
            All done
          </h3>
          <p className="text-sm text-text-secondary mt-1">
            {importedCount} transaction{importedCount !== 1 ? "s" : ""} imported
            and categorized
          </p>
          <div className="flex items-center justify-center gap-3 mt-6">
            <Button
              variant="outline"
              size="sm"
              className="border-navy-border text-text-secondary hover:text-text-primary"
              onClick={reset}
            >
              <Upload className="h-4 w-4 mr-1.5" />
              Upload another
            </Button>
            <Button
              size="sm"
              className="bg-emerald hover:bg-emerald/90 active:bg-emerald/80 text-navy font-semibold active:scale-[0.97] transition-all duration-150"
              onClick={() => {
                window.location.href = "/";
              }}
            >
              View dashboard
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

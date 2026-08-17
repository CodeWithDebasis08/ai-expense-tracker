export interface ParsedRow {
  rowIndex: number;
  date: string;
  description: string;
  amount: string;
  raw: Record<string, string>;
}

export interface ParseError {
  rowIndex: number;
  reason: string;
  raw: Record<string, string>;
}

export interface ColumnMapping {
  date: string;
  description: string;
  amount: string;
  debit?: string;
  credit?: string;
}

const DATE_COLUMNS = [
  "date", "transaction date", "post date", "posting date", "trans date",
  "value date", "settlement date", "booking date", "date posted",
  "date completed", "activity date", "txn date",
];

const DESC_COLUMNS = [
  "description", "desc", "memo", "payee", "merchant", "name",
  "transaction description", "details", "narrative", "particulars",
  "narration", "reference", "transaction detail",
];

const AMOUNT_COLUMNS = [
  "amount", "transaction amount", "amt", "value", "sum",
  "transaction value", "total", "amount inr",
];

const DEBIT_COLUMNS = [
  "debit", "debits", "withdrawal", "withdrawals", "money out",
  "payment", "payments", "charge", "charges", "debit amount",
  "debit amt", "withdrawal amount", "withdrawal amt", "withdrawal inr",
  "debit inr",
];

const CREDIT_COLUMNS = [
  "credit", "credits", "deposit", "depositories", "money in",
  "credit amount", "credit amt", "deposit amount", "deposit amt",
  "deposit inr", "credit inr",
];

function normalizeHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findColumn(headers: string[], candidates: string[]): string | null {
  const normalized = headers.map(normalizeHeader);
  for (const candidate of candidates) {
    const idx = normalized.indexOf(candidate);
    if (idx !== -1) return headers[idx];
  }
  return null;
}

export function detectColumns(headers: string[]): ColumnMapping | null {
  const date = findColumn(headers, DATE_COLUMNS);
  const description = findColumn(headers, DESC_COLUMNS);
  const amount = findColumn(headers, AMOUNT_COLUMNS);
  const debit = findColumn(headers, DEBIT_COLUMNS);
  const credit = findColumn(headers, CREDIT_COLUMNS);

  if (date && description && (amount || (debit && credit))) {
    return { date, description, amount: amount ?? "", debit: debit ?? undefined, credit: credit ?? undefined };
  }

  return null;
}

export function parseAmount(value: string): number | null {
  if (!value) return null;

  let cleaned = value.trim();
  const isNegative = cleaned.startsWith("-") || cleaned.startsWith("(");
  cleaned = cleaned.replace(/[()]/g, "").replace(/^[-+]/, "").trim();

  // Handle currency symbols
  cleaned = cleaned.replace(/[$\u20AC\u00A3\u00A5]/g, "").trim();

  // Detect thousands separator and decimal
  // e.g. "1,234.56" or "1.234,56" or "1 234.56"
  const hasCommaDot = /\d{1,3}(,\d{3})+\.\d{2}$/.test(cleaned);
  const hasDotComma = /\d{1,3}(\.\d{3})+,\d{2}$/.test(cleaned);
  const hasSpaceDot = /\d{1,3}(\s\d{3})+\.\d{2}$/.test(cleaned);

  if (hasCommaDot) {
    cleaned = cleaned.replace(/,/g, "");
  } else if (hasDotComma) {
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (hasSpaceDot) {
    cleaned = cleaned.replace(/\s/g, "");
  } else {
    // Single comma or dot as decimal
    const lastComma = cleaned.lastIndexOf(",");
    const lastDot = cleaned.lastIndexOf(".");
    if (lastComma > lastDot) {
      cleaned = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  }

  const num = parseFloat(cleaned);
  if (isNaN(num)) return null;

  const cents = Math.round(num * 100);
  return isNegative ? -cents : cents;
}

export function parseDate(value: string): Date | null {
  if (!value) return null;
  const trimmed = value.trim();

  // Try ISO format first: YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const d = new Date(parseInt(isoMatch[1]), parseInt(isoMatch[2]) - 1, parseInt(isoMatch[3]));
    if (!isNaN(d.getTime())) return d;
  }

  // Try DD/MM/YYYY or MM/DD/YYYY (auto-detect by plausibility)
  const slashMatch = trimmed.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);
  if (slashMatch) {
    const a = parseInt(slashMatch[1]);
    const b = parseInt(slashMatch[2]);
    let year = parseInt(slashMatch[3]);
    if (year < 100) year += 2000;

    // If a > 12, it must be DD/MM/YYYY
    if (a > 12) {
      const d = new Date(year, b - 1, a);
      if (!isNaN(d.getTime())) return d;
    }
    // If b > 12, it must be MM/DD/YYYY
    else if (b > 12) {
      const d = new Date(year, a - 1, b);
      if (!isNaN(d.getTime())) return d;
    }
    // Default: try MM/DD/YYYY first, fall back to DD/MM/YYYY
    else {
      const d1 = new Date(year, a - 1, b);
      const d2 = new Date(year, b - 1, a);
      if (!isNaN(d1.getTime())) return d1;
      if (!isNaN(d2.getTime())) return d2;
    }
  }

  // Try Date constructor as last resort
  const d = new Date(trimmed);
  if (!isNaN(d.getTime())) return d;

  return null;
}

export function parseCsvRows(
  headers: string[],
  data: Record<string, string>[]
): { rows: ParsedRow[]; errors: ParseError[] } {
  const mapping = detectColumns(headers);
  if (!mapping) {
    return {
      rows: [],
      errors: data.map((raw, i) => ({
        rowIndex: i + 2,
        reason: "Could not detect date, description, and amount columns",
        raw,
      })),
    };
  }

  const rows: ParsedRow[] = [];
  const errors: ParseError[] = [];

  for (let i = 0; i < data.length; i++) {
    const raw = data[i];
    const excelRowNum = i + 2; // +2 for 1-indexed + header row

    // Skip completely empty rows
    const values = Object.values(raw);
    if (values.every((v) => !v || v.trim() === "")) continue;

    const dateStr = mapping.date ? (raw[mapping.date] ?? "").trim() : "";
    const descStr = mapping.description ? (raw[mapping.description] ?? "").trim() : "";
    const amountStr = mapping.amount ? (raw[mapping.amount] ?? "").trim() : "";

    // For split debit/credit columns
    let combinedAmount = amountStr;
    if (!amountStr && mapping.debit && mapping.credit) {
      const debitVal = (raw[mapping.debit] ?? "").trim();
      const creditVal = (raw[mapping.credit] ?? "").trim();
      const debitNum = parseAmount(debitVal);
      const creditNum = parseAmount(creditVal);
      if (debitNum !== null && creditNum !== null) {
        combinedAmount = String((creditNum - debitNum) / 100);
      } else if (debitNum !== null) {
        combinedAmount = String(-Math.abs(debitNum) / 100);
      } else if (creditNum !== null) {
        combinedAmount = String(Math.abs(creditNum) / 100);
      }
    }

    const rowErrors: string[] = [];
    if (!dateStr) rowErrors.push("missing date");
    else if (!parseDate(dateStr)) rowErrors.push(`unparseable date "${dateStr}"`);

    if (!descStr) rowErrors.push("missing description");

    if (!combinedAmount) rowErrors.push("missing amount");
    else if (parseAmount(combinedAmount) === null)
      rowErrors.push(`unparseable amount "${combinedAmount}"`);

    if (rowErrors.length > 0) {
      errors.push({ rowIndex: excelRowNum, reason: rowErrors.join("; "), raw });
    } else {
      rows.push({
        rowIndex: excelRowNum,
        date: dateStr,
        description: descStr,
        amount: combinedAmount,
        raw,
      });
    }
  }

  return { rows, errors };
}

export function formatAmount(cents: number): string {
  const abs = Math.abs(cents);
  const dollars = (abs / 100).toFixed(2);
  return cents < 0 ? `-$${dollars}` : `$${dollars}`;
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

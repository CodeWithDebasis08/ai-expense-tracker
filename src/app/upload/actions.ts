"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseDate, parseAmount, type ParsedRow } from "@/lib/csv-parser";

const VALID_CATEGORIES = [
  "Food",
  "Rent",
  "Transport",
  "Subscriptions",
  "Shopping",
  "Utilities",
  "Entertainment",
  "Health",
  "Income",
  "Other",
];

export interface UploadResult {
  success: boolean;
  batchId?: string;
  importedCount?: number;
  error?: string;
}

function categorizeLocally(description: string, amount: number): string {
  const text = description.toLowerCase();

  if (
    amount > 0 &&
    /\b(salary|payroll|wage|interest|refund|cashback|reversal|credit|deposit)\b/.test(
      text
    )
  ) {
    return "Income";
  }

  if (
    /\b(swiggy|zomato|restaurant|cafe|coffee|food|grocery|blinkit|zepto|bigbasket)\b/.test(
      text
    )
  ) {
    return "Food";
  }
  if (
    /\b(uber|ola|rapido|metro|fuel|petrol|diesel|irctc|railway|bus|toll)\b/.test(
      text
    )
  ) {
    return "Transport";
  }
  if (
    /\b(netflix|spotify|prime|hotstar|youtube|subscription|recurring)\b/.test(
      text
    )
  ) {
    return "Subscriptions";
  }
  if (
    /\b(electricity|water|gas|broadband|internet|airtel|jio|vi|bsnl|utility)\b/.test(
      text
    )
  ) {
    return "Utilities";
  }
  if (/\b(rent|maintenance|landlord)\b/.test(text)) {
    return "Rent";
  }
  if (/\b(hospital|doctor|clinic|pharmacy|medical|medicine|apollo)\b/.test(text)) {
    return "Health";
  }
  if (/\b(movie|bookmyshow|game|gaming|concert|entertainment)\b/.test(text)) {
    return "Entertainment";
  }
  if (/\b(amazon|flipkart|myntra|ajio|meesho|shopping|mall|store)\b/.test(text)) {
    return "Shopping";
  }

  return amount > 0 ? "Income" : "Other";
}

export async function processUpload(
  filename: string,
  rows: ParsedRow[]
): Promise<UploadResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "You must be signed in to upload" };
  }

  if (!rows || rows.length === 0) {
    return { success: false, error: "No valid rows to import" };
  }

  const userId = session.user.id;
  const categoryRecords = await prisma.category.findMany({
    where: { name: { in: VALID_CATEGORIES } },
    select: { id: true, name: true },
  });
  const categoryMap = new Map(categoryRecords.map((c) => [c.name, c.id]));

  const batch = await prisma.uploadBatch.create({
    data: {
      userId,
      filename,
      transactionCount: rows.length,
    },
  });

  const transactions = rows.map((row) => {
    const date = parseDate(row.date)!;
    const amount = parseAmount(row.amount)!;
    const categoryName = categorizeLocally(row.description, amount);
    const categoryId = categoryMap.get(categoryName) ?? categoryMap.get("Other");

    return {
      userId,
      uploadBatchId: batch.id,
      date,
      description: row.description,
      amount,
      categoryId,
    };
  });

  await prisma.transaction.createMany({ data: transactions });

  return {
    success: true,
    batchId: batch.id,
    importedCount: transactions.length,
  };
}

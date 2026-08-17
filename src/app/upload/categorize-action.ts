"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

export interface CategorizeProgress {
  categorized: number;
  total: number;
  batchDone: boolean;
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

export async function categorizeBatch(
  batchId: string,
  _offset: number,
  limit: number
): Promise<CategorizeProgress> {
  const session = await auth();
  if (!session?.user?.id) {
    return { categorized: 0, total: 0, batchDone: false, error: "Not authenticated" };
  }

  const userId = session.user.id;

  const batch = await prisma.uploadBatch.findUnique({ where: { id: batchId } });
  if (!batch || batch.userId !== userId) {
    return { categorized: 0, total: 0, batchDone: false, error: "Batch not found" };
  }

  const totalCount = await prisma.transaction.count({
    where: { uploadBatchId: batchId, categoryId: null },
  });

  if (totalCount === 0) {
    return { categorized: batch.transactionCount, total: batch.transactionCount, batchDone: true };
  }

  const transactions = await prisma.transaction.findMany({
    where: { uploadBatchId: batchId, categoryId: null },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: { id: true, description: true, amount: true },
  });

  if (transactions.length === 0) {
    const doneCount = batch.transactionCount - totalCount;
    return { categorized: doneCount, total: batch.transactionCount, batchDone: true };
  }

  const categoryNames = VALID_CATEGORIES;
  const categoryRecords = await prisma.category.findMany({
    where: { name: { in: categoryNames } },
    select: { id: true, name: true },
  });
  const categoryMap = new Map(categoryRecords.map((c) => [c.name, c.id]));

  const updatePromises = transactions.map((t) => {
    const categoryName = categorizeLocally(t.description, t.amount);
    const categoryId = categoryMap.get(categoryName) ?? categoryMap.get("Other")!;
    return prisma.transaction.update({
      where: { id: t.id },
      data: { categoryId },
    });
  });

  await Promise.all(updatePromises);

  const remaining = await prisma.transaction.count({
    where: { uploadBatchId: batchId, categoryId: null },
  });

  return {
    categorized: batch.transactionCount - remaining,
    total: batch.transactionCount,
    batchDone: remaining === 0,
  };
}

export async function getBatchTransactionCount(
  batchId: string
): Promise<{ total: number; uncategorized: number }> {
  const session = await auth();
  if (!session?.user?.id) return { total: 0, uncategorized: 0 };

  const batch = await prisma.uploadBatch.findUnique({ where: { id: batchId } });
  if (!batch || batch.userId !== session.user.id) return { total: 0, uncategorized: 0 };

  const uncategorized = await prisma.transaction.count({
    where: { uploadBatchId: batchId, categoryId: null },
  });

  return { total: batch.transactionCount, uncategorized };
}

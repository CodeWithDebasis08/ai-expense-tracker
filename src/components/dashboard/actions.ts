"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";

export async function updateTransactionCategory(
  transactionId: string,
  categoryId: string
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Not authenticated" };
  }

  const tx = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!tx || tx.userId !== session.user.id) {
    return { success: false, error: "Transaction not found" };
  }

  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) {
    return { success: false, error: "Category not found" };
  }

  await prisma.transaction.update({
    where: { id: transactionId },
    data: { categoryId, isManualOverride: true },
  });

  return { success: true };
}

function parseMonth(month: string): { year: number; monthNum: number } {
  const [y, m] = month.split("-").map(Number);
  return { year: y, monthNum: m };
}

async function getCategoryTotals(userId: string, month: string) {
  const { year, monthNum } = parseMonth(month);
  const start = new Date(year, monthNum - 1, 1);
  const end = new Date(year, monthNum, 1);

  const rows = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: { userId, amount: { lt: 0 }, date: { gte: start, lt: end } },
    _sum: { amount: true },
  });

  const cats = await prisma.category.findMany({ select: { id: true, name: true } });
  const nameMap = new Map(cats.map((c) => [c.id, c.name]));

  return rows
    .filter((r) => r.categoryId !== null)
    .map((r) => ({
      category: nameMap.get(r.categoryId!) ?? "Uncategorized",
      total: Math.abs(Number(r._sum.amount ?? 0)),
    }))
    .sort((a, b) => b.total - a.total);
}

export async function generateInsight(
  currentMonth: string,
  previousMonth: string
): Promise<{ insight: string; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { insight: "", error: "Not authenticated" };
  }

  const [current, previous] = await Promise.all([
    getCategoryTotals(session.user.id, currentMonth),
    getCategoryTotals(session.user.id, previousMonth),
  ]);

  const currentTotal = current.reduce((sum, c) => sum + c.total, 0);
  const previousTotal = previous.reduce((sum, c) => sum + c.total, 0);

  if (current.length === 0 && previous.length === 0) {
    return { insight: "Not enough transaction data to generate insights yet." };
  }

  const formatDollar = (cents: number) => {
    const dollars = cents / 100;
    if (dollars >= 1000) return `$${dollars.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
    return `$${dollars.toFixed(2)}`;
  };

  const categoryDetails = current
    .map((c) => {
      const prev = previous.find((p) => p.category === c.category);
      const prevTotal = prev?.total ?? 0;
      const changePct =
        prevTotal > 0 ? ((c.total - prevTotal) / prevTotal) * 100 : null;
      const changeStr =
        changePct !== null
          ? `${changePct >= 0 ? "+" : ""}${changePct.toFixed(0)}% vs last month`
          : "new this month";
      return `- ${c.category}: ${formatDollar(c.total)} (${changeStr})`;
    })
    .join("\n");

  const prevOnly = previous
    .filter((p) => !current.some((c) => c.category === p.category))
    .map((p) => `- ${p.category}: ${formatDollar(p.total)} (dropped to $0)`)
    .join("\n");

  const overallChange =
    previousTotal > 0
      ? `${((currentTotal - previousTotal) / previousTotal * 100).toFixed(0)}%`
      : currentTotal > 0
        ? "new"
        : "no change";

  const prompt = `You are a financial analyst reviewing a user's monthly spending. Analyze the following data and provide a 2-3 sentence insight summary.

RULES:
- Always reference specific dollar amounts and percentages. Never use vague language like "some categories" or "a few areas".
- Highlight the 1-2 largest absolute or percentage changes. Call out any category that increased or decreased by more than 20%.
- If total spending changed significantly, lead with that.
- Tone: factual, direct, like a concise financial briefing. No fluff.

CURRENT MONTH (${currentMonth}) SPENDING:
Total: ${formatDollar(currentTotal)}
Overall change from previous month: ${overallChange}
${currentTotal > 0 ? `Previous month total: ${formatDollar(previousTotal)}` : ""}

Category breakdown:
${categoryDetails || "(no spending this month)"}
${prevOnly ? `\nCategories with $0 spending this month:\n${prevOnly}` : ""}

Write exactly 2-3 sentences. Be specific with numbers.`;

  try {
    const { text } = await generateText({
      model: openai("gpt-4o-mini"),
      prompt,
      maxOutputTokens: 250,
    });

    return { insight: text.trim() };
  } catch {
    return { insight: "", error: "Failed to generate insight" };
  }
}

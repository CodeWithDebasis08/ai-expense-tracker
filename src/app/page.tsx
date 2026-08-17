import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardClient } from "./dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [
    categories,
    availableMonths,
    currentMonthSpending,
    currentMonthCategoryBreakdown,
    currentMonthTransactions,
    prevMonthSpending,
    last6MonthsSpending,
    topCategoryResult,
  ] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true } }),

    prisma.transaction.findMany({
      where: { userId },
      select: { date: true },
      orderBy: { date: "desc" },
    }).then((txs) => {
      const monthSet = new Set<string>();
      txs.forEach((tx) => {
        const d = new Date(tx.date);
        monthSet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
      });
      return Array.from(monthSet).sort().reverse().map((m) => {
        const [y, mo] = m.split("-");
        const label = new Date(parseInt(y), parseInt(mo) - 1).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        });
        return { label, value: m };
      });
    }),

    prisma.transaction.aggregate({
      where: { userId, date: { gte: monthStart }, amount: { lt: 0 } },
      _sum: { amount: true },
    }),

    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: { userId, amount: { lt: 0 }, date: { gte: monthStart } },
      _sum: { amount: true },
      _count: true,
    }),

    prisma.transaction.findMany({
      where: { userId, date: { gte: monthStart } },
      include: { category: true },
      orderBy: { date: "desc" },
    }),

    prisma.transaction.aggregate({
      where: {
        userId,
        date: { gte: prevMonthStart, lt: monthStart },
        amount: { lt: 0 },
      },
      _sum: { amount: true },
    }),

    (async () => {
      const months: { start: Date; end: Date; label: string }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
        months.push({
          start: d,
          end,
          label: d.toLocaleDateString("en-US", { month: "short" }),
        });
      }

      const results = await Promise.all(
        months.map((m) =>
          prisma.transaction.aggregate({
            where: { userId, amount: { lt: 0 }, date: { gte: m.start, lt: m.end } },
            _sum: { amount: true },
          })
        )
      );

      return months.map((m, i) => ({
        label: m.label,
        value: Math.abs(results[i]._sum.amount ?? 0),
      }));
    })(),

    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: { userId, amount: { lt: 0 }, date: { gte: monthStart } },
      _sum: { amount: true },
      _count: true,
      orderBy: { _sum: { amount: "asc" } },
      take: 1,
    }),
  ]);

  const currentSpending = Math.abs(currentMonthSpending._sum.amount ?? 0);
  const prevSpending = Math.abs(prevMonthSpending._sum.amount ?? 0);
  const momChange =
    prevSpending > 0
      ? ((currentSpending - prevSpending) / prevSpending) * 100
      : currentSpending > 0
        ? 100
        : 0;

  const topCatId = topCategoryResult[0]?.categoryId;
  const topCatName = topCatId
    ? categories.find((c) => c.id === topCatId)?.name ?? "Other"
    : "None";

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const categoryData = currentMonthCategoryBreakdown
    .filter((c) => c.categoryId !== null)
    .map((c) => ({
      name: categoryMap.get(c.categoryId!) ?? "Uncategorized",
      total: Math.abs(c._sum.amount ?? 0),
      count: c._count,
    }))
    .sort((a, b) => b.total - a.total);

  const transactions = currentMonthTransactions.map((tx) => ({
    id: tx.id,
    date: tx.date.toISOString(),
    description: tx.description,
    amount: tx.amount,
    categoryId: tx.categoryId,
    categoryName: tx.category?.name ?? null,
  }));

  const sparkData = last6MonthsSpending.map((m) => m.value);

  return (
    <AppShell>
      <DashboardClient
        currentMonth={currentMonth}
        months={availableMonths.length > 0 ? availableMonths : [{ label: "This month", value: currentMonth }]}
        spending={currentSpending}
        topCategory={topCatName}
        momChange={momChange}
        sparkData={sparkData}
        categoryData={categoryData}
        transactions={transactions}
        categories={categories}
      />
    </AppShell>
  );
}

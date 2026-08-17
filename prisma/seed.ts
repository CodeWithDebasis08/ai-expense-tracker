import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const defaultCategories = [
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

async function main() {
  for (const name of defaultCategories) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name, isDefault: true },
    });
  }

  console.log(`Seeded ${defaultCategories.length} categories`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

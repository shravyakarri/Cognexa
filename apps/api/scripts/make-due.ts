import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const userId = process.argv[2];
  if (!userId) {
    console.error('Usage: tsx scripts/make-due.ts <userId>');
    process.exit(1);
  }
  const res = await prisma.reviewItem.updateMany({
    where: { userId },
    data: { dueAt: new Date(Date.now() - 60_000) },
  });
  console.log(`Updated ${res.count} review items to due now for user ${userId}.`);
}

main().finally(() => prisma.$disconnect());

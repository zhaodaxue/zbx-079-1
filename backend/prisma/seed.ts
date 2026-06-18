import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function addDays(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function computeAlertLevel(daysRemaining: number): { alertLevel: string; daysRemaining: number } {
  if (daysRemaining <= 0) return { alertLevel: 'expired', daysRemaining };
  if (daysRemaining <= 3) return { alertLevel: 'urgent', daysRemaining };
  if (daysRemaining <= 7) return { alertLevel: 'warning', daysRemaining };
  return { alertLevel: 'normal', daysRemaining };
}

function daysFromNow(target: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const t = new Date(target);
  t.setHours(0, 0, 0, 0);
  return Math.ceil((t.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

async function main() {
  console.log('Seeding database...');

  const items = [
    { name: '东北大米 5kg', quantity: 30, expiryDate: addDays(30), shelfNumber: 'A-01' },
    { name: '方便面 整箱', quantity: 50, expiryDate: addDays(60), shelfNumber: 'A-02' },
    { name: '牛奶 1L装', quantity: 20, expiryDate: addDays(5), shelfNumber: 'B-01' },
    { name: '全麦面包', quantity: 40, expiryDate: addDays(6), shelfNumber: 'B-02' },
    { name: '原味酸奶 200g', quantity: 25, expiryDate: addDays(2), shelfNumber: 'C-01' },
    { name: '鲜橙汁 1L', quantity: 15, expiryDate: addDays(1), shelfNumber: 'C-02' },
    { name: '奶油蛋糕', quantity: 8, expiryDate: addDays(-2), shelfNumber: 'D-01' },
  ];

  for (const item of items) {
    const days = daysFromNow(item.expiryDate);
    const { alertLevel, daysRemaining } = computeAlertLevel(days);

    await prisma.foodItem.create({
      data: {
        name: item.name,
        quantity: item.quantity,
        expiryDate: item.expiryDate,
        shelfNumber: item.shelfNumber,
        alertLevel,
        daysRemaining,
      },
    });
  }

  console.log('Seed data created successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

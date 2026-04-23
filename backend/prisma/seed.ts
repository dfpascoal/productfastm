import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const electronics = await prisma.category.upsert({
    where: { id: 1 },
    update: {},
    create: { name: 'Electronics' },
  });

  const phones = await prisma.category.upsert({
    where: { id: 2 },
    update: {},
    create: { name: 'Smartphones', parentId: electronics.id },
  });

  const clothing = await prisma.category.upsert({
    where: { id: 3 },
    update: {},
    create: { name: 'Clothing' },
  });

  await prisma.product.create({
    data: {
      name: 'iPhone 15 Pro',
      price: 999.99,
      categories: { create: [{ categoryId: phones.id }] },
    },
  });

  await prisma.product.create({
    data: {
      name: 'MacBook Air M3',
      price: 1299.00,
      categories: { create: [{ categoryId: electronics.id }] },
    },
  });

  await prisma.product.create({
    data: {
      name: 'Winter Jacket',
      price: 149.90,
      categories: { create: [{ categoryId: clothing.id }] },
    },
  });

  console.log('Seed completed');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

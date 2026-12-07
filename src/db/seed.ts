import * as dotenv from 'dotenv';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, pool } from './index.ts';
import { platformSettings, products, productVariants, users } from './schema.ts';
import { hashPassword, provisionSuperuser } from './auth.ts';

dotenv.config();

async function seed() {
  const catalog = [
    {
      sku: 'BWM-SHOE-001', name: 'Stride Everyday Runner', subtitle: 'Lightweight everyday footwear, built for all-day comfort.',
      category: 'Footwear', subCategory: 'Everyday Shoes', brand: 'B-Mart', hsnCode: '640299', gstRate: 12,
      wholesalePrice: 589, mrp: 999, minOrderQty: 12, unit: 'Pairs', visualType: 'shoe_sport', primaryColor: '#8fa54f',
      tag: 'Bestseller', specsJson: '{"fit":"Regular","upper":"Breathable mesh","sole":"Cushioned EVA"}',
      variants: ['6', '7', '8', '9', '10'].map((size) => ({
        variantSku: `BWM-SHOE-001-${size}`, variantType: 'Size', sizeLabel: size, colorName: 'Olive', colorHex: '#8fa54f', stock: 48,
      })),
    },
    {
      sku: 'BWM-CYCLE-001', name: 'Trail 26 Mountain Cycle', subtitle: 'A sturdy 26-inch multi-speed cycle for every neighbourhood ride.',
      category: 'Cycles', subCategory: 'Mountain Cycles', brand: 'B-Mart', hsnCode: '871200', gstRate: 12,
      wholesalePrice: 6490, mrp: 8990, minOrderQty: 2, unit: 'Pcs', visualType: 'cycle_mtb', primaryColor: '#d98556',
      tag: 'Trade favourite', specsJson: '{"wheel":"26 inch","frame":"Hi-tensile steel","gears":"7 speed"}',
      variants: [
        { variantSku: 'BWM-CYCLE-001-ORANGE', variantType: 'Colour', sizeLabel: '26T', colorName: 'Desert Orange', colorHex: '#d98556', stock: 18 },
        { variantSku: 'BWM-CYCLE-001-GREEN', variantType: 'Colour', sizeLabel: '26T', colorName: 'Forest Green', colorHex: '#526b46', stock: 18 },
      ],
    },
    {
      sku: 'BWM-BAG-001', name: 'Campus Daypack', subtitle: 'Durable school/college backpack with multiple compartments.',
      category: 'Bags', subCategory: 'Backpacks', brand: 'B-Mart', hsnCode: '420292', gstRate: 12,
      wholesalePrice: 499, mrp: 899, minOrderQty: 10, unit: 'Pcs', visualType: 'bag_daypack', primaryColor: '#1d4ed8',
      tag: 'New Arrival', specsJson: '{"capacity":"25L","material":"Polyester","compartments":"3"}',
      variants: [
        { variantSku: 'BWM-BAG-001-BLUE', variantType: 'Colour', sizeLabel: '25L', colorName: 'Royal Blue', colorHex: '#1d4ed8', stock: 40 },
        { variantSku: 'BWM-BAG-001-BLACK', variantType: 'Colour', sizeLabel: '25L', colorName: 'Matte Black', colorHex: '#111827', stock: 40 },
      ],
    },
  ];

  for (const item of catalog) {
    const { variants, ...productValues } = item;
    await db.insert(products).values({ ...productValues, isActive: true }).onConflictDoNothing({ target: products.sku });
    const [product] = await db.select().from(products).where(eq(products.sku, item.sku)).limit(1);
    if (!product) throw new Error(`Could not load seeded product ${item.sku}`);

    for (const variant of variants) {
      const { stock, ...variantValues } = variant;
      await db.insert(productVariants).values({
        productId: product.id,
        ...variantValues,
        openingStock: stock,
        stockIn: 0,
        stockOut: 0,
        reservedStock: 0,
        currentStock: stock,
        minStockAlert: Math.max(2, Math.round(stock * 0.2)),
      }).onConflictDoNothing({ target: productVariants.variantSku });
    }
  }

  const sampleUsers = [
    { email: 'school@bmart.partner.com', name: 'Green Valley School', role: 'school', businessName: 'Green Valley School', businessType: 'Bags' },
    { email: 'college@bmart.partner.com', name: 'City College Stores', role: 'college', businessName: 'City College Stores', businessType: 'Bags' },
  ];
  for (const su of sampleUsers) {
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, su.email)).limit(1);
    if (!existing) {
      await db.insert(users).values({
        uid: randomUUID(),
        email: su.email,
        passwordHash: hashPassword('Partner@123'),
        name: su.name,
        role: su.role,
        approvalStatus: 'approved',
        isActive: true,
        businessName: su.businessName,
        businessType: su.businessType,
        mobile: '+91 98765 43210',
        city: 'Coimbatore',
      });
    }
  }

  const [settings] = await db.select({ id: platformSettings.id }).from(platformSettings).limit(1);
  if (!settings) await db.insert(platformSettings).values({});
  if (process.env.SUPERUSER_PASSWORD) {
    await provisionSuperuser();
    console.log('Provisioned the configured B-Mart superuser.');
  } else {
    console.log('SUPERUSER_PASSWORD is not set; admin login has not been provisioned.');
  }
  console.log('Seeded the B-Mart footwear, cycle, and bag products plus school/college users.');
}

seed().catch((error) => {
  console.error('Database seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => {
  await pool.end();
});

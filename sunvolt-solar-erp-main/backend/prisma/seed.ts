import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('Password123!', 10);

  // ---------- Users ----------
  const [admin, sales, warehouse, accounts] = await Promise.all([
    prisma.user.upsert({
      where: { email: 'admin@sunvolt.in' },
      update: { name: 'Raj Malhotra' },
      create: { name: 'Raj Malhotra', email: 'admin@sunvolt.in', passwordHash: password, role: 'ADMIN' },
    }),
    prisma.user.upsert({
      where: { email: 'sales@sunvolt.in' },
      update: { name: 'Arjun Rao' },
      create: { name: 'Arjun Rao', email: 'sales@sunvolt.in', passwordHash: password, role: 'SALES' },
    }),
    prisma.user.upsert({
      where: { email: 'warehouse@sunvolt.in' },
      update: { name: 'Suresh Naidu' },
      create: { name: 'Suresh Naidu', email: 'warehouse@sunvolt.in', passwordHash: password, role: 'WAREHOUSE' },
    }),
    prisma.user.upsert({
      where: { email: 'accounts@sunvolt.in' },
      update: { name: 'Divya Sharma' },
      create: { name: 'Divya Sharma', email: 'accounts@sunvolt.in', passwordHash: password, role: 'ACCOUNTS' },
    }),
  ]);

  // ---------- Products ----------
  // SunVolt Solar distributes inverters, batteries, panels, charge controllers, and BOS accessories.
  const productDefs = [
    { name: 'SunVolt Pure Sine Inverter 1kVA', sku: 'INV-1K', category: 'Inverters', unitPrice: 8500, currentStock: 40, minStockAlertQty: 10, location: 'Warehouse A - Rack 1' },
    { name: 'SunVolt Pure Sine Inverter 2kVA', sku: 'INV-2K', category: 'Inverters', unitPrice: 14500, currentStock: 25, minStockAlertQty: 8, location: 'Warehouse A - Rack 1' },
    { name: 'SunVolt Hybrid Solar Inverter 3.5kVA', sku: 'INV-3.5K-HYB', category: 'Inverters', unitPrice: 32000, currentStock: 14, minStockAlertQty: 5, location: 'Warehouse A - Rack 2' },
    { name: 'SunVolt Hybrid Solar Inverter 5kVA', sku: 'INV-5K-HYB', category: 'Inverters', unitPrice: 45000, currentStock: 4, minStockAlertQty: 5, location: 'Warehouse A - Rack 2' },
    { name: 'SunVolt On-Grid Inverter 10kVA (3-Phase)', sku: 'INV-10K-OG', category: 'Inverters', unitPrice: 98000, currentStock: 6, minStockAlertQty: 3, location: 'Warehouse A - Rack 3' },
    { name: 'PowerCell Tubular Battery 100Ah', sku: 'BAT-100AH', category: 'Batteries', unitPrice: 10500, currentStock: 30, minStockAlertQty: 10, location: 'Warehouse B - Bay 1' },
    { name: 'PowerCell Tubular Battery 150Ah', sku: 'BAT-150AH', category: 'Batteries', unitPrice: 15000, currentStock: 3, minStockAlertQty: 8, location: 'Warehouse B - Bay 1' },
    { name: 'PowerCell Tubular Battery 200Ah', sku: 'BAT-200AH', category: 'Batteries', unitPrice: 19500, currentStock: 18, minStockAlertQty: 6, location: 'Warehouse B - Bay 2' },
    { name: 'PowerCell Lithium (LiFePO4) Battery 100Ah 12V', sku: 'BAT-LI-100', category: 'Batteries', unitPrice: 42000, currentStock: 9, minStockAlertQty: 4, location: 'Warehouse B - Bay 3' },
    { name: 'SunVolt Polycrystalline Panel 165W', sku: 'PNL-165W-POLY', category: 'Solar Panels', unitPrice: 4200, currentStock: 60, minStockAlertQty: 20, location: 'Warehouse C - Yard' },
    { name: 'SunVolt Mono PERC Panel 335W', sku: 'PNL-335W-MONO', category: 'Solar Panels', unitPrice: 8900, currentStock: 45, minStockAlertQty: 15, location: 'Warehouse C - Yard' },
    { name: 'SunVolt Mono PERC Panel 545W', sku: 'PNL-545W-MONO', category: 'Solar Panels', unitPrice: 13800, currentStock: 2, minStockAlertQty: 10, location: 'Warehouse C - Yard' },
    { name: 'MPPT Solar Charge Controller 40A', sku: 'MPPT-40A', category: 'Charge Controllers', unitPrice: 6800, currentStock: 22, minStockAlertQty: 8, location: 'Warehouse A - Rack 4' },
    { name: 'MPPT Solar Charge Controller 60A', sku: 'MPPT-60A', category: 'Charge Controllers', unitPrice: 9600, currentStock: 11, minStockAlertQty: 5, location: 'Warehouse A - Rack 4' },
    { name: 'PWM Solar Charge Controller 30A', sku: 'PWM-30A', category: 'Charge Controllers', unitPrice: 1800, currentStock: 35, minStockAlertQty: 10, location: 'Warehouse A - Rack 4' },
    { name: 'Solar DC Cable 4mm (100m roll)', sku: 'CBL-DC-4MM', category: 'Accessories', unitPrice: 3200, currentStock: 50, minStockAlertQty: 15, location: 'Warehouse D - Shelf 1' },
    { name: 'MC4 Connector Pair', sku: 'MC4-PAIR', category: 'Accessories', unitPrice: 120, currentStock: 400, minStockAlertQty: 100, location: 'Warehouse D - Shelf 2' },
    { name: 'Solar Panel Mounting Structure (2 Panel)', sku: 'MNT-2P', category: 'Accessories', unitPrice: 2600, currentStock: 0, minStockAlertQty: 10, location: 'Warehouse D - Shelf 3' },
  ];

  const products = [];
  for (const p of productDefs) {
    products.push(await prisma.product.upsert({ where: { sku: p.sku }, update: {}, create: p }));
  }
  const bySku = Object.fromEntries(products.map((p) => [p.sku, p]));

  // ---------- Customers ----------
  const customerDefs = [
    {
      id: 'seed-cust-01',
      name: 'Ravi Kumar',
      mobile: '9876543210',
      email: 'ravi@kumartraders.in',
      businessName: 'Kumar Traders',
      gstNumber: '36ABCDE1234F1Z5',
      customerType: 'WHOLESALE' as const,
      address: 'Begum Bazaar, Hyderabad, Telangana',
      status: 'ACTIVE' as const,
      notes: 'Regular bulk buyer, prefers hybrid inverters. Net 15 payment terms.',
    },
    {
      id: 'seed-cust-02',
      name: 'Lakshmi Prasanna',
      mobile: '9848012345',
      email: 'lakshmi.p@gmail.com',
      businessName: null,
      gstNumber: null,
      customerType: 'RETAIL' as const,
      address: 'Kukatpally, Hyderabad, Telangana',
      status: 'ACTIVE' as const,
      notes: 'Bought a 2kVA home inverter + 150Ah battery combo for her flat.',
    },
    {
      id: 'seed-cust-03',
      name: 'Mohammed Irfan',
      mobile: '9912345678',
      email: 'irfan@greensunenergy.co.in',
      businessName: 'Green Sun Energy Pvt Ltd',
      gstNumber: '36AAFCG5678H1Z2',
      customerType: 'DISTRIBUTOR' as const,
      address: 'Industrial Area, Nacharam, Hyderabad, Telangana',
      status: 'ACTIVE' as const,
      notes: 'Regional distributor covering Warangal and Karimnagar. Orders panels + MPPT controllers in bulk.',
    },
    {
      id: 'seed-cust-04',
      name: 'Srinivas Chowdary',
      mobile: '9700011223',
      email: 'srinivas.c@outlook.com',
      businessName: 'Chowdary Solar Solutions',
      gstNumber: '37ABCPC1122L1Z9',
      customerType: 'WHOLESALE' as const,
      address: 'Vijayawada, Andhra Pradesh',
      status: 'LEAD' as const,
      notes: 'Enquired about on-grid 10kVA systems for a commercial rooftop project. Awaiting site survey.',
    },
    {
      id: 'seed-cust-05',
      name: 'Anita Reddy',
      mobile: '9440099887',
      email: null,
      businessName: null,
      gstNumber: null,
      customerType: 'RETAIL' as const,
      address: 'Miyapur, Hyderabad, Telangana',
      status: 'LEAD' as const,
      notes: 'Walked in asking about lithium batteries for a small backup setup. Price sensitive.',
    },
    {
      id: 'seed-cust-06',
      name: 'Venkatesh Rao',
      mobile: '9963344556',
      email: 'venkat.rao@yahoo.com',
      businessName: 'Rao Electricals',
      gstNumber: '36AABCR9988K1Z4',
      customerType: 'WHOLESALE' as const,
      address: 'Secunderabad, Telangana',
      status: 'INACTIVE' as const,
      notes: 'No orders in the last 6 months, was previously buying tubular batteries monthly. Follow up to re-engage.',
    },
  ];

  const customers = [];
  for (const c of customerDefs) {
    customers.push(await prisma.customer.upsert({ where: { id: c.id }, update: {}, create: c }));
  }
  const byCust = Object.fromEntries(customers.map((c) => [c.id, c]));

  // ---------- Follow-ups ----------
  await prisma.followUp.createMany({
    data: [
      {
        customerId: byCust['seed-cust-01'].id,
        note: 'Called to confirm next month\u2019s stock order of 10x 2kVA inverters. Confirmed, PO expected by end of week.',
        createdById: sales.id,
      },
      {
        customerId: byCust['seed-cust-03'].id,
        note: 'Site visit done in Warangal branch. Distributor wants a standing order of 335W panels every fortnight.',
        createdById: sales.id,
      },
      {
        customerId: byCust['seed-cust-04'].id,
        note: 'Shared quotation for 10kVA on-grid system with mounting structure. Awaiting their electrical consultant\u2019s approval.',
        createdById: sales.id,
      },
      {
        customerId: byCust['seed-cust-05'].id,
        note: 'Explained lithium vs tubular battery cost difference. Will decide after checking budget with family.',
        createdById: sales.id,
      },
      {
        customerId: byCust['seed-cust-06'].id,
        note: 'Tried calling twice, no response. Will try again next week before marking as lost.',
        createdById: sales.id,
      },
    ],
  });

  // ---------- Sample Sales Challans ----------
  // One CONFIRMED challan (stock already deducted) and one DRAFT challan (stock untouched),
  // to demonstrate both states described in the assignment.

  const confirmedItems = [
    { product: bySku['INV-2K'], quantity: 2 },
    { product: bySku['BAT-150AH'], quantity: 2 },
  ];
  const confirmedTotalQty = confirmedItems.reduce((sum, i) => sum + i.quantity, 0);

  const challan1 = await prisma.salesChallan.upsert({
    where: { challanNumber: 'SV-CH-0001' },
    update: {},
    create: {
      challanNumber: 'SV-CH-0001',
      customerId: byCust['seed-cust-02'].id,
      totalQuantity: confirmedTotalQty,
      status: 'CONFIRMED',
      createdById: sales.id,
      items: {
        create: confirmedItems.map((i) => ({
          productId: i.product.id,
          productNameSnap: i.product.name,
          skuSnap: i.product.sku,
          unitPriceSnap: i.product.unitPrice,
          quantity: i.quantity,
        })),
      },
    },
  });

  // Deduct stock + log movements for the confirmed challan, only if this is a fresh seed run.
  // (Plain sequential awaits rather than an interactive $transaction: seeding is a one-time,
  // idempotent script, and an interactive transaction can time out on higher-latency
  // connections like Neon's pooled free tier before all the awaits inside it finish.)
  const existingMovements = await prisma.stockMovement.count({
    where: { reason: { contains: challan1.challanNumber } },
  });
  if (existingMovements === 0) {
    for (const i of confirmedItems) {
      await prisma.product.update({
        where: { id: i.product.id },
        data: { currentStock: { decrement: i.quantity } },
      });
      await prisma.stockMovement.create({
        data: {
          productId: i.product.id,
          quantity: i.quantity,
          movementType: 'OUT',
          reason: `Sales challan ${challan1.challanNumber} confirmed`,
          createdById: warehouse.id,
        },
      });
    }
  }

  const draftItems = [
    { product: bySku['PNL-335W-MONO'], quantity: 20 },
    { product: bySku['MPPT-60A'], quantity: 4 },
  ];
  const draftTotalQty = draftItems.reduce((sum, i) => sum + i.quantity, 0);

  await prisma.salesChallan.upsert({
    where: { challanNumber: 'SV-CH-0002' },
    update: {},
    create: {
      challanNumber: 'SV-CH-0002',
      customerId: byCust['seed-cust-03'].id,
      totalQuantity: draftTotalQty,
      status: 'DRAFT',
      createdById: sales.id,
      items: {
        create: draftItems.map((i) => ({
          productId: i.product.id,
          productNameSnap: i.product.name,
          skuSnap: i.product.sku,
          unitPriceSnap: i.product.unitPrice,
          quantity: i.quantity,
        })),
      },
    },
  });

  // ---------- Extra inbound stock movement (goods received) ----------
  const existingInbound = await prisma.stockMovement.count({ where: { reason: 'Initial stock received from supplier' } });
  if (existingInbound === 0) {
    await prisma.stockMovement.create({
      data: {
        productId: bySku['PNL-165W-POLY'].id,
        quantity: 60,
        movementType: 'IN',
        reason: 'Initial stock received from supplier',
        createdById: warehouse.id,
      },
    });
  }

  console.log('Seed complete.');
  console.log('Test login credentials (password for all: Password123!):');
  console.log(`  Admin:     ${admin.email}`);
  console.log(`  Sales:     ${sales.email}`);
  console.log(`  Warehouse: ${warehouse.email}`);
  console.log(`  Accounts:  ${accounts.email}`);
  console.log(`Seeded ${products.length} products across Inverters, Batteries, Solar Panels, Charge Controllers, and Accessories.`);
  console.log(`Seeded ${customers.length} customers (retail, wholesale, distributor mix) with follow-up notes.`);
  console.log('Seeded 1 CONFIRMED challan (SV-CH-0001, stock deducted) and 1 DRAFT challan (SV-CH-0002, stock untouched).');
  console.log('Low stock items to check on the dashboard: BAT-150AH, INV-5K-HYB, PNL-545W-MONO, MNT-2P (0 stock).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
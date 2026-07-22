import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../config/prisma';
import { asyncHandler, ApiError } from '../middleware/errorHandler';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// Generates a challan number like CH-2026-0001, sequential per year.
async function generateChallanNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `CH-${year}-`;

  const last = await prisma.salesChallan.findFirst({
    where: { challanNumber: { startsWith: prefix } },
    orderBy: { challanNumber: 'desc' },
  });

  let nextSeq = 1;
  if (last) {
    const lastSeq = parseInt(last.challanNumber.replace(prefix, ''), 10);
    if (!isNaN(lastSeq)) nextSeq = lastSeq + 1;
  }

  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

// GET /challans?status=&customerId=&page=&limit=
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status, customerId } = req.query as Record<string, string>;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);

    const where: any = {};
    if (status) where.status = status;
    if (customerId) where.customerId = customerId;

    const [total, challans] = await Promise.all([
      prisma.salesChallan.count({ where }),
      prisma.salesChallan.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { customer: { select: { name: true, mobile: true } }, items: true },
      }),
    ]);

    res.json({ data: challans, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  })
);

// GET /challans/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const challan = await prisma.salesChallan.findUnique({
      where: { id: req.params.id },
      include: { customer: true, items: true, createdBy: { select: { name: true } } },
    });
    if (!challan) throw new ApiError(404, 'Challan not found');
    res.json(challan);
  })
);

// POST /challans - create as DRAFT or CONFIRMED
// body: { customerId, status?: 'DRAFT'|'CONFIRMED', items: [{ productId, quantity }] }
router.post(
  '/',
  authorize('ADMIN', 'SALES'),
  [
    body('customerId').isString().notEmpty().withMessage('customerId is required'),
    body('items').isArray({ min: 1 }).withMessage('At least one product line item is required'),
    body('items.*.productId').isString().notEmpty(),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Each item quantity must be at least 1'),
    body('status').optional().isIn(['DRAFT', 'CONFIRMED']),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) throw new ApiError(400, errors.array()[0].msg);

    const { customerId, items, status } = req.body as {
      customerId: string;
      items: { productId: string; quantity: number }[];
      status?: 'DRAFT' | 'CONFIRMED';
    };
    const finalStatus = status || 'DRAFT';

    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) throw new ApiError(404, 'Customer not found');

    // Merge duplicate productId lines so stock checks are accurate
    const mergedItems = new Map<string, number>();
    for (const item of items) {
      mergedItems.set(item.productId, (mergedItems.get(item.productId) || 0) + item.quantity);
    }

    const productIds = Array.from(mergedItems.keys());
    const products = await prisma.product.findMany({ where: { id: { in: productIds } } });

    if (products.length !== productIds.length) {
      throw new ApiError(404, 'One or more products in the challan were not found');
    }

    // If confirming immediately, validate stock BEFORE writing anything.
    if (finalStatus === 'CONFIRMED') {
      for (const product of products) {
        const qty = mergedItems.get(product.id)!;
        if (product.currentStock < qty) {
          throw new ApiError(
            400,
            `Insufficient stock for "${product.name}" (SKU: ${product.sku}). Available: ${product.currentStock}, requested: ${qty}`
          );
        }
      }
    }

    const challanNumber = await generateChallanNumber();
    const totalQuantity = Array.from(mergedItems.values()).reduce((a, b) => a + b, 0);

    const result = await prisma.$transaction(
      async (tx) => {
        const challan = await tx.salesChallan.create({
          data: {
            challanNumber,
            customerId,
            totalQuantity,
            status: finalStatus,
            createdById: req.user!.id,
            items: {
              create: products.map((p) => ({
                productId: p.id,
                productNameSnap: p.name,
                skuSnap: p.sku,
                unitPriceSnap: p.unitPrice,
                quantity: mergedItems.get(p.id)!,
              })),
            },
          },
          include: { items: true, customer: true },
        });

        // Only reduce stock if confirmed immediately (drafts don't touch inventory)
        if (finalStatus === 'CONFIRMED') {
          for (const product of products) {
            const qty = mergedItems.get(product.id)!;
            await tx.product.update({
              where: { id: product.id },
              data: { currentStock: { decrement: qty } },
            });
            await tx.stockMovement.create({
              data: {
                productId: product.id,
                quantity: qty,
                movementType: 'OUT',
                reason: `Sales challan ${challanNumber}`,
                createdById: req.user!.id,
              },
            });
          }
        }

        return challan;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    res.status(201).json(result);
  })
);

// PATCH /challans/:id/confirm - confirm a DRAFT challan, reducing stock
router.patch(
  '/:id/confirm',
  authorize('ADMIN', 'SALES'),
  asyncHandler(async (req, res) => {
    const challan = await prisma.salesChallan.findUnique({ where: { id: req.params.id }, include: { items: true } });
    if (!challan) throw new ApiError(404, 'Challan not found');
    if (challan.status !== 'DRAFT') {
      throw new ApiError(400, `Only DRAFT challans can be confirmed. Current status: ${challan.status}`);
    }

    // Re-check live stock at confirmation time, not just at draft creation time.
    const productIds = challan.items.map((i) => i.productId);
    const products = await prisma.product.findMany({ where: { id: { in: productIds } } });
    const stockById = new Map(products.map((p) => [p.id, p]));

    for (const item of challan.items) {
      const product = stockById.get(item.productId);
      if (!product || product.currentStock < item.quantity) {
        throw new ApiError(
          400,
          `Insufficient stock for "${item.productNameSnap}" (SKU: ${item.skuSnap}). Available: ${product?.currentStock ?? 0}, requested: ${item.quantity}`
        );
      }
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        for (const item of challan.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { currentStock: { decrement: item.quantity } },
          });
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              quantity: item.quantity,
              movementType: 'OUT',
              reason: `Sales challan ${challan.challanNumber} confirmed`,
              createdById: req.user!.id,
            },
          });
        }
        return tx.salesChallan.update({
          where: { id: challan.id },
          data: { status: 'CONFIRMED' },
          include: { items: true, customer: true },
        });
      },
      { maxWait: 10000, timeout: 20000 }
    );

    res.json(updated);
  })
);

// PATCH /challans/:id/cancel - cancel a challan; restores stock if it was CONFIRMED
router.patch(
  '/:id/cancel',
  authorize('ADMIN', 'SALES'),
  asyncHandler(async (req, res) => {
    const challan = await prisma.salesChallan.findUnique({ where: { id: req.params.id }, include: { items: true } });
    if (!challan) throw new ApiError(404, 'Challan not found');
    if (challan.status === 'CANCELLED') {
      throw new ApiError(400, 'Challan is already cancelled');
    }

    const wasConfirmed = challan.status === 'CONFIRMED';

    const updated = await prisma.$transaction(
      async (tx) => {
        if (wasConfirmed) {
          for (const item of challan.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { currentStock: { increment: item.quantity } },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                quantity: item.quantity,
                movementType: 'IN',
                reason: `Sales challan ${challan.challanNumber} cancelled - stock restored`,
                createdById: req.user!.id,
              },
            });
          }
        }
        return tx.salesChallan.update({ where: { id: challan.id }, data: { status: 'CANCELLED' } });
      },
      { maxWait: 10000, timeout: 20000 }
    );

    res.json(updated);
  })
);

export default router;

import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../config/prisma';
import { asyncHandler, ApiError } from '../middleware/errorHandler';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// GET /products?search=&lowStock=true&page=&limit=
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search, lowStock } = req.query as Record<string, string>;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, allMatching] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({ where, orderBy: { createdAt: 'desc' } }),
    ]);

    // lowStock filter done in-memory since it's a column-to-column comparison
    let products = allMatching;
    if (lowStock === 'true') {
      products = products.filter((p) => p.currentStock <= p.minStockAlertQty);
    }

    const paginated = products.slice((page - 1) * limit, page * limit);

    res.json({
      data: paginated,
      pagination: { page, limit, total: lowStock === 'true' ? products.length : total, totalPages: Math.ceil((lowStock === 'true' ? products.length : total) / limit) },
    });
  })
);

// GET /products/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { movements: { orderBy: { createdAt: 'desc' }, take: 50, include: { createdBy: { select: { name: true } } } } },
    });
    if (!product) throw new ApiError(404, 'Product not found');
    res.json(product);
  })
);

// POST /products
router.post(
  '/',
  authorize('ADMIN', 'WAREHOUSE'),
  [
    body('name').isString().trim().notEmpty().withMessage('Product name is required'),
    body('sku').isString().trim().notEmpty().withMessage('SKU is required'),
    body('unitPrice').isFloat({ min: 0 }).withMessage('Unit price must be a non-negative number'),
    body('currentStock').optional().isInt({ min: 0 }),
    body('minStockAlertQty').optional().isInt({ min: 0 }),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) throw new ApiError(400, errors.array()[0].msg);

    const { name, sku, category, unitPrice, currentStock, minStockAlertQty, location } = req.body;

    const product = await prisma.product.create({
      data: {
        name,
        sku,
        category,
        unitPrice,
        currentStock: currentStock ?? 0,
        minStockAlertQty: minStockAlertQty ?? 0,
        location,
      },
    });

    // If created with an initial stock count, log it as an IN movement for audit trail
    if (currentStock && currentStock > 0) {
      await prisma.stockMovement.create({
        data: {
          productId: product.id,
          quantity: currentStock,
          movementType: 'IN',
          reason: 'Initial stock on product creation',
          createdById: req.user!.id,
        },
      });
    }

    res.status(201).json(product);
  })
);

// PUT /products/:id
router.put(
  '/:id',
  authorize('ADMIN', 'WAREHOUSE'),
  [
    body('unitPrice').optional().isFloat({ min: 0 }),
    body('minStockAlertQty').optional().isInt({ min: 0 }),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) throw new ApiError(400, errors.array()[0].msg);

    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new ApiError(404, 'Product not found');

    const { name, sku, category, unitPrice, minStockAlertQty, location } = req.body;

    // Note: currentStock is intentionally NOT editable here - it must only change
    // via stock movements, so the movement log stays the single source of truth.
    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: { name, sku, category, unitPrice, minStockAlertQty, location },
    });

    res.json(product);
  })
);

// POST /products/:id/stock-movements - record a stock IN/OUT and adjust currentStock atomically
router.post(
  '/:id/stock-movements',
  authorize('ADMIN', 'WAREHOUSE'),
  [
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
    body('movementType').isIn(['IN', 'OUT']).withMessage('movementType must be IN or OUT'),
    body('reason').isString().trim().notEmpty().withMessage('Reason is required'),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) throw new ApiError(400, errors.array()[0].msg);

    const { quantity, movementType, reason } = req.body;

    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) throw new ApiError(404, 'Product not found');

    if (movementType === 'OUT' && product.currentStock < quantity) {
      throw new ApiError(400, `Insufficient stock. Available: ${product.currentStock}, requested: ${quantity}`);
    }

    const newStock = movementType === 'IN' ? product.currentStock + quantity : product.currentStock - quantity;

    // Run as a transaction so the movement log and stock count never drift apart.
    const [movement, updatedProduct] = await prisma.$transaction([
      prisma.stockMovement.create({
        data: {
          productId: product.id,
          quantity,
          movementType,
          reason,
          createdById: req.user!.id,
        },
      }),
      prisma.product.update({
        where: { id: product.id },
        data: { currentStock: newStock },
      }),
    ]);

    res.status(201).json({ movement, product: updatedProduct });
  })
);

export default router;

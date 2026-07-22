import { Router } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../config/prisma';
import { asyncHandler, ApiError } from '../middleware/errorHandler';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// GET /customers?search=&status=&type=&page=&limit=
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search, status, type } = req.query as Record<string, string>;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { mobile: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
        { businessName: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (status) where.status = status;
    if (type) where.customerType = type;

    const [total, customers] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    res.json({
      data: customers,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  })
);

// GET /customers/:id - detail page, includes follow-up history and challans
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        followUps: { orderBy: { followUpAt: 'desc' }, include: { createdBy: { select: { name: true } } } },
        challans: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!customer) throw new ApiError(404, 'Customer not found');
    res.json(customer);
  })
);

// POST /customers
router.post(
  '/',
  authorize('ADMIN', 'SALES'),
  [
    body('name').isString().trim().notEmpty().withMessage('Name is required'),
    body('mobile').isString().trim().notEmpty().withMessage('Mobile number is required'),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email'),
    body('customerType').optional().isIn(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR']),
    body('status').optional().isIn(['LEAD', 'ACTIVE', 'INACTIVE']),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) throw new ApiError(400, errors.array()[0].msg);

    const { name, mobile, email, businessName, gstNumber, customerType, address, status, followUpDate, notes } =
      req.body;

    const customer = await prisma.customer.create({
      data: {
        name,
        mobile,
        email,
        businessName,
        gstNumber,
        customerType: customerType || 'RETAIL',
        address,
        status: status || 'LEAD',
        followUpDate: followUpDate ? new Date(followUpDate) : null,
        notes,
      },
    });

    res.status(201).json(customer);
  })
);

// PUT /customers/:id
router.put(
  '/:id',
  authorize('ADMIN', 'SALES'),
  [
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email'),
    body('customerType').optional().isIn(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR']),
    body('status').optional().isIn(['LEAD', 'ACTIVE', 'INACTIVE']),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) throw new ApiError(400, errors.array()[0].msg);

    const existing = await prisma.customer.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new ApiError(404, 'Customer not found');

    const { name, mobile, email, businessName, gstNumber, customerType, address, status, followUpDate, notes } =
      req.body;

    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: {
        name,
        mobile,
        email,
        businessName,
        gstNumber,
        customerType,
        address,
        status,
        followUpDate: followUpDate ? new Date(followUpDate) : undefined,
        notes,
      },
    });

    res.json(customer);
  })
);

// POST /customers/:id/follow-ups - add a follow-up note
router.post(
  '/:id/follow-ups',
  authorize('ADMIN', 'SALES'),
  [body('note').isString().trim().notEmpty().withMessage('Note text is required')],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) throw new ApiError(400, errors.array()[0].msg);

    const customer = await prisma.customer.findUnique({ where: { id: req.params.id } });
    if (!customer) throw new ApiError(404, 'Customer not found');

    const followUp = await prisma.followUp.create({
      data: {
        customerId: req.params.id,
        note: req.body.note,
        followUpAt: req.body.followUpAt ? new Date(req.body.followUpAt) : new Date(),
        createdById: req.user!.id,
      },
    });

    res.status(201).json(followUp);
  })
);

export default router;

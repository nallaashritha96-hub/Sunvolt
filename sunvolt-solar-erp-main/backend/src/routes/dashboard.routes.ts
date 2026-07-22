import { Router } from 'express';
import prisma from '../config/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// GET /dashboard/summary - quick counts for the admin home screen
router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const [totalCustomers, leadCustomers, totalProducts, lowStockProducts, draftChallans, confirmedChallans] =
      await Promise.all([
        prisma.customer.count(),
        prisma.customer.count({ where: { status: 'LEAD' } }),
        prisma.product.count(),
        prisma.product.findMany().then((ps) => ps.filter((p) => p.currentStock <= p.minStockAlertQty).length),
        prisma.salesChallan.count({ where: { status: 'DRAFT' } }),
        prisma.salesChallan.count({ where: { status: 'CONFIRMED' } }),
      ]);

    res.json({
      totalCustomers,
      leadCustomers,
      totalProducts,
      lowStockProducts,
      draftChallans,
      confirmedChallans,
    });
  })
);

export default router;

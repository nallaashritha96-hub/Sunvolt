import { PrismaClient } from '@prisma/client';

// Reuse a single PrismaClient instance across the app (recommended pattern
// to avoid exhausting DB connections during dev hot-reload).
const prisma = new PrismaClient();

export default prisma;

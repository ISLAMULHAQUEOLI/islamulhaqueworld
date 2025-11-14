import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { UserRole } from '@prisma/client';
import prisma from '../utils/prisma.util';
import { AuthRequest } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res) => {
  try {
    const where: any = {};
    if (req.user!.role !== UserRole.SUPER_ADMIN) {
      where.schoolId = req.user!.schoolId;
    }
    const classes = await prisma.class.findMany({
      where,
      include: { academicYear: true, _count: { select: { students: true } } }
    });
    res.json({ success: true, data: classes });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch classes' });
  }
});

router.get('/:id/students', async (req, res) => {
  try {
    const students = await prisma.student.findMany({
      where: { classId: req.params.id },
      include: { user: true }
    });
    res.json({ success: true, data: students });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch students' });
  }
});

export default router;

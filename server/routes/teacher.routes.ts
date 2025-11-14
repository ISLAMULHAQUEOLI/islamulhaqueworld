import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { UserRole } from '@prisma/client';
import prisma from '../utils/prisma.util';
import { AuthRequest } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', authorize(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN), async (req: AuthRequest, res) => {
  try {
    const where: any = {};
    if (req.user!.role !== UserRole.SUPER_ADMIN) {
      where.schoolId = req.user!.schoolId;
    }
    const teachers = await prisma.teacher.findMany({
      where,
      include: { user: true, subjects: { include: { subject: true, class: true } } }
    });
    res.json({ success: true, data: teachers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch teachers' });
  }
});

router.get('/:id', authorize(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN, UserRole.TEACHER), async (req, res) => {
  try {
    const teacher = await prisma.teacher.findUnique({
      where: { id: req.params.id },
      include: { user: true, school: true, subjects: { include: { subject: true, class: true } } }
    });
    if (!teacher) return res.status(404).json({ success: false, message: 'Teacher not found' });
    res.json({ success: true, data: teacher });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch teacher' });
  }
});

export default router;

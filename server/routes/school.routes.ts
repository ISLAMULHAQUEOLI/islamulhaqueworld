import { Router } from 'express';
import {
  getAllSchools,
  getSchoolById,
  createSchool,
  updateSchool,
  deleteSchool,
  toggleSchoolStatus
} from '../controllers/school.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { UserRole } from '@prisma/client';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Super admin only routes
router.get('/', authorize(UserRole.SUPER_ADMIN), getAllSchools);
router.post('/', authorize(UserRole.SUPER_ADMIN), createSchool);
router.delete('/:id', authorize(UserRole.SUPER_ADMIN), deleteSchool);
router.patch('/:id/toggle-status', authorize(UserRole.SUPER_ADMIN), toggleSchoolStatus);

// Super admin and school admin can view and update
router.get('/:id', authorize(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN), getSchoolById);
router.put('/:id', authorize(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN), updateSchool);

export default router;

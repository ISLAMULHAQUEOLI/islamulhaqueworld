import { Router } from 'express';
import {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  getStudentAttendance
} from '../controllers/student.controller';
import { authenticate, authorize, checkSchoolAccess } from '../middleware/auth.middleware';
import { UserRole } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', authorize(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN, UserRole.TEACHER, UserRole.RECEPTIONIST), getAllStudents);
router.get('/:id', authorize(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN, UserRole.TEACHER, UserRole.STUDENT, UserRole.PARENT, UserRole.RECEPTIONIST), getStudentById);
router.post('/', authorize(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN, UserRole.RECEPTIONIST), checkSchoolAccess, createStudent);
router.put('/:id', authorize(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN, UserRole.RECEPTIONIST), updateStudent);
router.delete('/:id', authorize(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN), deleteStudent);
router.get('/:id/attendance', authorize(UserRole.SUPER_ADMIN, UserRole.SCHOOL_ADMIN, UserRole.TEACHER, UserRole.STUDENT, UserRole.PARENT), getStudentAttendance);

export default router;

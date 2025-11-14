import { Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma.util';
import { AuthRequest } from '../middleware/auth.middleware';
import { UserRole } from '@prisma/client';

export const getAllStudents = async (req: AuthRequest, res: Response) => {
  try {
    const { schoolId, classId, status } = req.query;
    
    const where: any = {};
    
    if (req.user!.role !== UserRole.SUPER_ADMIN) {
      where.schoolId = req.user!.schoolId;
    } else if (schoolId) {
      where.schoolId = schoolId as string;
    }
    
    if (classId) where.classId = classId as string;
    if (status) where.status = status as string;

    const students = await prisma.student.findMany({
      where,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            avatar: true
          }
        },
        class: true,
        parents: {
          include: {
            parent: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true,
                    phone: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: students
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch students'
    });
  }
};

export const getStudentById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        user: true,
        class: true,
        school: true,
        parents: {
          include: {
            parent: {
              include: {
                user: true
              }
            }
          }
        },
        attendances: {
          orderBy: { date: 'desc' },
          take: 30
        },
        examResults: {
          include: {
            exam: true
          }
        },
        feePayments: {
          include: {
            feeCategory: true
          }
        }
      }
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    res.json({
      success: true,
      data: student
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch student'
    });
  }
};

export const createStudent = async (req: AuthRequest, res: Response) => {
  try {
    const {
      schoolId,
      classId,
      firstName,
      lastName,
      email,
      phone,
      password,
      admissionNumber,
      rollNumber,
      dateOfBirth,
      gender,
      bloodGroup,
      address,
      city,
      state,
      postalCode,
      admissionDate
    } = req.body;

    const finalSchoolId = req.user!.role === UserRole.SUPER_ADMIN ? schoolId : req.user!.schoolId;

    // Check if admission number exists
    const existingStudent = await prisma.student.findUnique({
      where: { admissionNumber }
    });

    if (existingStudent) {
      return res.status(400).json({
        success: false,
        message: 'Admission number already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create student with user
    const student = await prisma.student.create({
      data: {
        schoolId: finalSchoolId!,
        classId,
        admissionNumber,
        rollNumber,
        dateOfBirth: new Date(dateOfBirth),
        gender,
        bloodGroup,
        address,
        city,
        state,
        postalCode,
        admissionDate: new Date(admissionDate),
        user: {
          create: {
            schoolId: finalSchoolId!,
            email,
            password: hashedPassword,
            role: UserRole.STUDENT,
            firstName,
            lastName,
            phone
          }
        }
      },
      include: {
        user: true,
        class: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: student
    });
  } catch (error) {
    console.error('Create student error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create student'
    });
  }
};

export const updateStudent = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData.id;
    delete updateData.userId;
    delete updateData.schoolId;
    delete updateData.admissionNumber;

    const student = await prisma.student.update({
      where: { id },
      data: updateData,
      include: {
        user: true,
        class: true
      }
    });

    res.json({
      success: true,
      message: 'Student updated successfully',
      data: student
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update student'
    });
  }
};

export const deleteStudent = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const student = await prisma.student.findUnique({
      where: { id }
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Delete user (cascade will delete student)
    await prisma.user.delete({
      where: { id: student.userId }
    });

    res.json({
      success: true,
      message: 'Student deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete student'
    });
  }
};

export const getStudentAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    const where: any = { studentId: id };
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }

    const attendances = await prisma.attendance.findMany({
      where,
      orderBy: { date: 'desc' }
    });

    const stats = {
      total: attendances.length,
      present: attendances.filter(a => a.status === 'present').length,
      absent: attendances.filter(a => a.status === 'absent').length,
      late: attendances.filter(a => a.status === 'late').length,
      halfDay: attendances.filter(a => a.status === 'half-day').length
    };

    res.json({
      success: true,
      data: {
        attendances,
        stats
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance'
    });
  }
};

import { Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma.util';
import { AuthRequest } from '../middleware/auth.middleware';
import { UserRole } from '@prisma/client';

export const getAllSchools = async (req: AuthRequest, res: Response) => {
  try {
    const schools = await prisma.school.findMany({
      include: {
        _count: {
          select: {
            students: true,
            teachers: true,
            classes: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: schools
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch schools'
    });
  }
};

export const getSchoolById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const school = await prisma.school.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            students: true,
            teachers: true,
            classes: true,
            users: true
          }
        }
      }
    });

    if (!school) {
      return res.status(404).json({
        success: false,
        message: 'School not found'
      });
    }

    res.json({
      success: true,
      data: school
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch school'
    });
  }
};

export const createSchool = async (req: AuthRequest, res: Response) => {
  try {
    const {
      name,
      code,
      email,
      phone,
      address,
      city,
      state,
      country,
      postalCode,
      website,
      established,
      adminFirstName,
      adminLastName,
      adminEmail,
      adminPassword
    } = req.body;

    // Check if school code already exists
    const existingSchool = await prisma.school.findUnique({
      where: { code }
    });

    if (existingSchool) {
      return res.status(400).json({
        success: false,
        message: 'School code already exists'
      });
    }

    // Check if admin email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: adminEmail }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Admin email already exists'
      });
    }

    // Hash admin password
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // Create school with admin user
    const school = await prisma.school.create({
      data: {
        name,
        code,
        email,
        phone,
        address,
        city,
        state,
        country,
        postalCode,
        website,
        established: established ? new Date(established) : null,
        users: {
          create: {
            email: adminEmail,
            password: hashedPassword,
            role: UserRole.SCHOOL_ADMIN,
            firstName: adminFirstName,
            lastName: adminLastName,
            phone
          }
        }
      },
      include: {
        users: {
          where: { role: UserRole.SCHOOL_ADMIN }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'School created successfully',
      data: school
    });
  } catch (error) {
    console.error('Create school error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create school'
    });
  }
};

export const updateSchool = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData.code;
    delete updateData.id;

    const school = await prisma.school.update({
      where: { id },
      data: updateData
    });

    res.json({
      success: true,
      message: 'School updated successfully',
      data: school
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update school'
    });
  }
};

export const deleteSchool = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    await prisma.school.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'School deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete school'
    });
  }
};

export const toggleSchoolStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const school = await prisma.school.findUnique({
      where: { id }
    });

    if (!school) {
      return res.status(404).json({
        success: false,
        message: 'School not found'
      });
    }

    const updatedSchool = await prisma.school.update({
      where: { id },
      data: { isActive: !school.isActive }
    });

    res.json({
      success: true,
      message: `School ${updatedSchool.isActive ? 'activated' : 'deactivated'} successfully`,
      data: updatedSchool
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to toggle school status'
    });
  }
};

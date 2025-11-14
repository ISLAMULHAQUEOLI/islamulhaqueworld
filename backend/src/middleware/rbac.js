/**
 * Role-Based Access Control (RBAC) Middleware
 * Controls access to routes based on user roles
 */

const ROLE_HIERARCHY = {
  super_admin: 100,
  school_admin: 80,
  teacher: 60,
  accountant: 50,
  librarian: 50,
  receptionist: 50,
  parent: 30,
  student: 20,
};

/**
 * Check if user has required role
 */
const checkRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    }

    const userRole = req.user.role;

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'You do not have permission to access this resource',
          requiredRoles: allowedRoles,
          userRole: userRole,
        },
      });
    }

    next();
  };
};

/**
 * Check if user has minimum role level
 * Example: minRole('teacher') allows teacher, school_admin, super_admin
 */
const minRole = (minimumRole) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    }

    const userRole = req.user.role;
    const userLevel = ROLE_HIERARCHY[userRole] || 0;
    const requiredLevel = ROLE_HIERARCHY[minimumRole] || 0;

    if (userLevel < requiredLevel) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Insufficient permissions',
          minimumRole: minimumRole,
          userRole: userRole,
        },
      });
    }

    next();
  };
};

/**
 * Super Admin Only
 */
const superAdminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'This action requires super admin privileges',
      },
    });
  }
  next();
};

/**
 * School Admin or Higher
 */
const schoolAdminOrHigher = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      },
    });
  }

  const allowedRoles = ['super_admin', 'school_admin'];
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'This action requires school admin or super admin privileges',
      },
    });
  }

  next();
};

/**
 * Check resource ownership
 * Allows users to access only their own resources
 */
const checkOwnership = (resourceUserIdField = 'user_id') => {
  return (req, res, next) => {
    // Super admin and school admin can access all
    if (req.user && ['super_admin', 'school_admin'].includes(req.user.role)) {
      return next();
    }

    // Check if user is accessing their own resource
    const resourceUserId = req.params[resourceUserIdField] || req.body[resourceUserIdField];

    if (resourceUserId !== req.user.user_id) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'You can only access your own resources',
        },
      });
    }

    next();
  };
};

/**
 * Parent can only view their own children
 */
const checkParentAccess = async (req, res, next) => {
  if (req.user.role === 'parent') {
    // Verify student belongs to this parent
    const studentId = req.params.id || req.params.student_id;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Student ID required',
        },
      });
    }

    const Student = require('../models/Student');
    const student = await Student.findOne({
      where: {
        student_id: studentId,
        parent_id: req.user.user_id,
        school_id: req.schoolId,
      },
    });

    if (!student) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'You can only access your own children',
        },
      });
    }
  }

  next();
};

/**
 * Teacher can only view assigned classes/students
 */
const checkTeacherAccess = async (req, res, next) => {
  if (req.user.role === 'teacher') {
    // Add logic to verify teacher is assigned to the class/subject
    // This is a simplified version
    req.teacherClassRestriction = true;
  }

  next();
};

/**
 * Permission checker with custom logic
 */
const checkPermission = (permissionCheck) => {
  return async (req, res, next) => {
    try {
      const hasPermission = await permissionCheck(req);

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to perform this action',
          },
        });
      }

      next();
    } catch (error) {
      console.error('Permission check error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'PERMISSION_ERROR',
          message: 'Error checking permissions',
        },
      });
    }
  };
};

/**
 * Module-specific permissions
 */
const PERMISSIONS = {
  // Student Management
  students: {
    view: ['super_admin', 'school_admin', 'teacher', 'parent', 'receptionist', 'accountant'],
    create: ['super_admin', 'school_admin', 'receptionist'],
    update: ['super_admin', 'school_admin', 'receptionist'],
    delete: ['super_admin', 'school_admin'],
  },

  // Teacher Management
  teachers: {
    view: ['super_admin', 'school_admin', 'teacher'],
    create: ['super_admin', 'school_admin'],
    update: ['super_admin', 'school_admin'],
    delete: ['super_admin', 'school_admin'],
  },

  // Attendance
  attendance: {
    view: ['super_admin', 'school_admin', 'teacher', 'parent', 'student'],
    mark: ['super_admin', 'school_admin', 'teacher', 'receptionist'],
    update: ['super_admin', 'school_admin', 'teacher'],
    delete: ['super_admin', 'school_admin'],
  },

  // Exams & Results
  exams: {
    view: ['super_admin', 'school_admin', 'teacher', 'parent', 'student'],
    create: ['super_admin', 'school_admin', 'teacher'],
    update: ['super_admin', 'school_admin', 'teacher'],
    delete: ['super_admin', 'school_admin'],
    enterMarks: ['super_admin', 'school_admin', 'teacher'],
  },

  // Fees & Payments
  fees: {
    view: ['super_admin', 'school_admin', 'accountant', 'parent'],
    create: ['super_admin', 'school_admin', 'accountant'],
    update: ['super_admin', 'school_admin', 'accountant'],
    delete: ['super_admin', 'school_admin'],
    collectPayment: ['super_admin', 'school_admin', 'accountant', 'receptionist'],
  },

  // Library
  library: {
    view: ['super_admin', 'school_admin', 'librarian', 'teacher', 'student'],
    create: ['super_admin', 'school_admin', 'librarian'],
    update: ['super_admin', 'school_admin', 'librarian'],
    delete: ['super_admin', 'school_admin', 'librarian'],
    issueBook: ['super_admin', 'school_admin', 'librarian'],
  },

  // Transport
  transport: {
    view: ['super_admin', 'school_admin', 'receptionist', 'parent'],
    create: ['super_admin', 'school_admin'],
    update: ['super_admin', 'school_admin'],
    delete: ['super_admin', 'school_admin'],
  },

  // Notices
  notices: {
    view: ['super_admin', 'school_admin', 'teacher', 'student', 'parent', 'accountant', 'librarian', 'receptionist'],
    create: ['super_admin', 'school_admin', 'teacher'],
    update: ['super_admin', 'school_admin', 'teacher'],
    delete: ['super_admin', 'school_admin'],
  },
};

/**
 * Check module permission
 */
const checkModulePermission = (module, action) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    }

    const allowedRoles = PERMISSIONS[module]?.[action];

    if (!allowedRoles || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `You do not have permission to ${action} ${module}`,
          requiredRoles: allowedRoles,
        },
      });
    }

    next();
  };
};

module.exports = {
  checkRole,
  minRole,
  superAdminOnly,
  schoolAdminOrHigher,
  checkOwnership,
  checkParentAccess,
  checkTeacherAccess,
  checkPermission,
  checkModulePermission,
  PERMISSIONS,
  ROLE_HIERARCHY,
};

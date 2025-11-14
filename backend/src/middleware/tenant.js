const School = require('../models/School');
const { setTenantContext } = require('../config/database');
const { getCache, setCache } = require('../config/redis');

/**
 * Multi-Tenant Isolation Middleware
 * Identifies school/tenant and sets database context
 */
const tenantMiddleware = async (req, res, next) => {
  try {
    let school = null;

    // Strategy 1: Extract from subdomain (e.g., school1.schoolhub.com)
    const hostname = req.hostname;
    const parts = hostname.split('.');

    if (parts.length >= 3) {
      // Subdomain exists
      const subdomain = parts[0];

      // Check cache first
      const cacheKey = `school:subdomain:${subdomain}`;
      school = await getCache(cacheKey);

      if (!school) {
        school = await School.findOne({
          where: { subdomain, status: 'active' },
        });

        if (school) {
          await setCache(cacheKey, school.toJSON(), 600); // Cache for 10 minutes
        }
      }
    }

    // Strategy 2: Extract from custom header (X-School-Code)
    if (!school && req.headers['x-school-code']) {
      const schoolCode = req.headers['x-school-code'];

      const cacheKey = `school:code:${schoolCode}`;
      school = await getCache(cacheKey);

      if (!school) {
        school = await School.findOne({
          where: { school_code: schoolCode, status: 'active' },
        });

        if (school) {
          await setCache(cacheKey, school.toJSON(), 600);
        }
      }
    }

    // Strategy 3: Extract from path (e.g., /api/v1/school1/...)
    if (!school && req.path.includes('/school/')) {
      const pathParts = req.path.split('/');
      const schoolIndex = pathParts.indexOf('school');
      if (schoolIndex !== -1 && pathParts[schoolIndex + 1]) {
        const schoolCode = pathParts[schoolIndex + 1];

        const cacheKey = `school:code:${schoolCode}`;
        school = await getCache(cacheKey);

        if (!school) {
          school = await School.findOne({
            where: { school_code: schoolCode, status: 'active' },
          });

          if (school) {
            await setCache(cacheKey, school.toJSON(), 600);
          }
        }
      }
    }

    // Strategy 4: Use school_id from authenticated user (if not super_admin)
    if (!school && req.user && req.user.school_id) {
      const cacheKey = `school:id:${req.user.school_id}`;
      school = await getCache(cacheKey);

      if (!school) {
        school = await School.findOne({
          where: {
            school_id: req.user.school_id,
            status: 'active',
          },
        });

        if (school) {
          await setCache(cacheKey, school.toJSON(), 600);
        }
      }
    }

    // Super admin can bypass tenant requirement for certain routes
    if (!school && req.user && req.user.role === 'super_admin') {
      // Allow super admin to access without school context
      req.isSuperAdmin = true;
      return next();
    }

    // If no school found, return error
    if (!school) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'SCHOOL_NOT_FOUND',
          message: 'School not found or inactive. Please check your URL or school code.',
        },
      });
    }

    // Check if school subscription is expired
    if (school.subscription_expires_at && new Date(school.subscription_expires_at) < new Date()) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'SUBSCRIPTION_EXPIRED',
          message: 'School subscription has expired. Please contact support.',
        },
      });
    }

    // Attach school to request
    req.school = school;
    req.schoolId = school.school_id;

    // Set database context for Row-Level Security
    await setTenantContext(school.school_id);

    // Verify user belongs to this school (if authenticated)
    if (req.user && req.user.role !== 'super_admin') {
      if (req.user.school_id && req.user.school_id !== school.school_id) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have access to this school',
          },
        });
      }
    }

    next();
  } catch (error) {
    console.error('Tenant middleware error:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'TENANT_ERROR',
        message: 'Error identifying school tenant',
      },
    });
  }
};

/**
 * Optional Tenant Middleware
 * Tries to identify tenant but doesn't require it
 */
const optionalTenantMiddleware = async (req, res, next) => {
  try {
    await tenantMiddleware(req, res, next);
  } catch (error) {
    // Continue without tenant context
    next();
  }
};

/**
 * Ensure User Belongs to School
 * Additional validation middleware
 */
const ensureSchoolAccess = (req, res, next) => {
  // Super admin can access all schools
  if (req.user && req.user.role === 'super_admin') {
    return next();
  }

  // Check if user's school matches request school
  if (!req.schoolId || !req.user || req.user.school_id !== req.schoolId) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'ACCESS_DENIED',
        message: 'You do not have access to this school',
      },
    });
  }

  next();
};

module.exports = {
  tenantMiddleware,
  optionalTenantMiddleware,
  ensureSchoolAccess,
};

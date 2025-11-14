# 🏗️ SYSTEM ARCHITECTURE - Multi-Tenant School Management System

## 📐 Architecture Overview

**Pattern:** Microservices-Ready Monolith with Multi-Tenant SaaS Architecture
**Deployment Model:** Cloud-Native (AWS/Azure/GCP compatible)
**Scalability:** Horizontal scaling with load balancing
**Database Strategy:** Shared Database with Row-Level Security

---

## 🎯 System Architecture Diagram

```
                                    ┌─────────────────────────┐
                                    │   Internet / Users      │
                                    └────────────┬────────────┘
                                                 │
                        ┌────────────────────────┼────────────────────────┐
                        │                        │                        │
                   ┌────▼─────┐          ┌──────▼──────┐          ┌──────▼──────┐
                   │  School A │          │  School B   │          │ Super Admin │
                   │  Domain   │          │  Domain     │          │   Panel     │
                   └────┬─────┘          └──────┬──────┘          └──────┬──────┘
                        │                        │                        │
                        └────────────────────────┼────────────────────────┘
                                                 │
                                    ┌────────────▼────────────┐
                                    │   Load Balancer (Nginx) │
                                    │   SSL/TLS Termination   │
                                    └────────────┬────────────┘
                                                 │
                        ┌────────────────────────┼────────────────────────┐
                        │                        │                        │
                   ┌────▼─────┐          ┌──────▼──────┐          ┌──────▼──────┐
                   │  Web App │          │  Web App    │          │  Web App    │
                   │ Instance 1│          │ Instance 2  │          │ Instance 3  │
                   └────┬─────┘          └──────┬──────┘          └──────┬──────┘
                        │                        │                        │
                        └────────────────────────┼────────────────────────┘
                                                 │
                        ┌────────────────────────┴────────────────────────┐
                        │                                                  │
                ┌───────▼───────┐                              ┌──────────▼──────────┐
                │   API Layer   │                              │   WebSocket Server  │
                │   (Express)   │                              │   (Real-time)       │
                └───────┬───────┘                              └─────────────────────┘
                        │
        ┌───────────────┼───────────────┬───────────────────────┐
        │               │               │                       │
┌───────▼──────┐ ┌──────▼──────┐ ┌────▼────────┐     ┌────────▼─────────┐
│Auth Service  │ │Business Logic│ │File Storage │     │  Cache Layer     │
│(JWT/RBAC)    │ │   Services   │ │   (S3/CDN)  │     │    (Redis)       │
└───────┬──────┘ └──────┬──────┘ └─────────────┘     └──────────────────┘
        │               │
        └───────────────┼───────────────────────────────────┐
                        │                                   │
                ┌───────▼──────────┐              ┌─────────▼────────┐
                │   PostgreSQL DB  │              │  Backup Storage  │
                │  (Multi-Tenant)  │              │  (Daily Backups) │
                └──────────────────┘              └──────────────────┘
```

---

## 🧩 Component Architecture

### 1. Frontend Layer (React + Tailwind CSS)

```
frontend/
├── public/
│   ├── index.html
│   └── assets/
├── src/
│   ├── components/
│   │   ├── common/           # Reusable components
│   │   │   ├── Button.jsx
│   │   │   ├── Input.jsx
│   │   │   ├── Modal.jsx
│   │   │   └── Table.jsx
│   │   ├── layout/           # Layout components
│   │   │   ├── Header.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── Footer.jsx
│   │   └── modules/          # Feature modules
│   │       ├── auth/
│   │       ├── dashboard/
│   │       ├── students/
│   │       ├── teachers/
│   │       ├── exams/
│   │       ├── fees/
│   │       ├── library/
│   │       └── transport/
│   ├── contexts/
│   │   ├── AuthContext.jsx
│   │   └── SchoolContext.jsx
│   ├── hooks/
│   │   ├── useAuth.js
│   │   └── useApi.js
│   ├── services/
│   │   ├── api.js
│   │   └── auth.js
│   ├── utils/
│   │   ├── validators.js
│   │   └── helpers.js
│   ├── routes/
│   │   └── index.jsx
│   ├── App.jsx
│   └── index.jsx
```

### 2. Backend Layer (Node.js + Express)

```
backend/
├── src/
│   ├── config/
│   │   ├── database.js       # DB connection
│   │   ├── jwt.js            # JWT configuration
│   │   └── app.js            # App configuration
│   ├── middleware/
│   │   ├── auth.js           # JWT verification
│   │   ├── tenant.js         # Multi-tenant isolation
│   │   ├── rbac.js           # Role-based access
│   │   ├── validation.js     # Input validation
│   │   ├── errorHandler.js   # Error handling
│   │   └── rateLimiter.js    # Rate limiting
│   ├── models/
│   │   ├── School.js
│   │   ├── User.js
│   │   ├── Student.js
│   │   ├── Teacher.js
│   │   ├── Class.js
│   │   ├── Exam.js
│   │   ├── Fee.js
│   │   └── ... (all entities)
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── studentController.js
│   │   ├── teacherController.js
│   │   ├── examController.js
│   │   ├── feeController.js
│   │   └── ... (all modules)
│   ├── services/
│   │   ├── authService.js
│   │   ├── emailService.js
│   │   ├── pdfService.js
│   │   └── analyticsService.js
│   ├── routes/
│   │   ├── index.js
│   │   ├── auth.js
│   │   ├── students.js
│   │   ├── teachers.js
│   │   └── ... (all routes)
│   ├── utils/
│   │   ├── validators.js
│   │   ├── helpers.js
│   │   └── logger.js
│   └── app.js
├── tests/
│   ├── unit/
│   └── integration/
├── package.json
└── .env.example
```

---

## 🔐 Multi-Tenant Architecture

### Tenant Identification Strategy

1. **Subdomain-based:** `school1.schoolhub.com`
2. **Path-based:** `schoolhub.com/school1`
3. **Header-based:** `X-School-Code: SCHOOL001`

### Implementation:

```javascript
// Middleware: Tenant Identification
const tenantMiddleware = async (req, res, next) => {
  try {
    // Extract school identifier
    const subdomain = req.hostname.split('.')[0];
    const schoolCode = req.headers['x-school-code'];
    const pathSchool = req.path.split('/')[1];

    // Lookup school
    const school = await School.findOne({
      where: {
        $or: [
          { subdomain },
          { school_code: schoolCode },
          { school_code: pathSchool }
        ]
      }
    });

    if (!school) {
      return res.status(404).json({ error: 'School not found' });
    }

    // Attach to request
    req.school = school;
    req.schoolId = school.school_id;

    // Set database context for RLS
    await db.query('SET app.current_school_id = $1', [school.school_id]);

    next();
  } catch (error) {
    next(error);
  }
};
```

---

## 🎭 Role-Based Access Control (RBAC)

### Permission Matrix

| Feature                | Super Admin | School Admin | Teacher | Student | Parent | Accountant | Librarian | Receptionist |
|------------------------|-------------|--------------|---------|---------|--------|------------|-----------|--------------|
| Manage Schools         | ✅          | ❌           | ❌      | ❌      | ❌     | ❌         | ❌        | ❌           |
| View All Data          | ✅          | ✅           | 📊      | 📊     | 📊    | 📊        | 📊       | 📊          |
| Add/Edit Students      | ✅          | ✅           | ❌      | ❌      | ❌     | ❌         | ❌        | ✅           |
| View Students          | ✅          | ✅           | ✅      | ❌      | 👨‍👩‍👧    | ✅         | ✅        | ✅           |
| Add/Edit Teachers      | ✅          | ✅           | ❌      | ❌      | ❌     | ❌         | ❌        | ❌           |
| Mark Attendance        | ✅          | ✅           | ✅      | ❌      | ❌     | ❌         | ❌        | ✅           |
| Enter Exam Marks       | ✅          | ✅           | ✅      | ❌      | ❌     | ❌         | ❌        | ❌           |
| View Results           | ✅          | ✅           | ✅      | 👤     | 👨‍👩‍👧    | ❌         | ❌        | ❌           |
| Manage Fees            | ✅          | ✅           | ❌      | ❌      | ❌     | ✅         | ❌        | ❌           |
| Collect Payments       | ✅          | ✅           | ❌      | ❌      | ❌     | ✅         | ❌        | ✅           |
| Issue Books            | ✅          | ✅           | ❌      | ❌      | ❌     | ❌         | ✅        | ❌           |
| Manage Transport       | ✅          | ✅           | ❌      | ❌      | ❌     | ❌         | ❌        | ✅           |
| Post Notices           | ✅          | ✅           | ✅      | ❌      | ❌     | ❌         | ❌        | ❌           |
| View Notices           | ✅          | ✅           | ✅      | ✅     | ✅    | ✅         | ✅        | ✅           |

**Legend:**
- ✅ Full Access
- 📊 Limited to assigned classes/subjects
- 👤 Own data only
- 👨‍👩‍👧 Own children only
- ❌ No Access

### RBAC Implementation:

```javascript
// Middleware: Role-based Access Control
const checkPermission = (requiredRoles) => {
  return (req, res, next) => {
    const userRole = req.user.role;

    if (!requiredRoles.includes(userRole)) {
      return res.status(403).json({
        error: 'Forbidden: Insufficient permissions'
      });
    }

    next();
  };
};

// Usage in routes
router.post('/students',
  authenticate,
  checkPermission(['super_admin', 'school_admin', 'receptionist']),
  studentController.create
);
```

---

## 🔒 Security Architecture

### 1. Authentication Flow

```
User Login
    │
    ├─► Validate Credentials
    │       │
    │       ├─► Success
    │       │     ├─► Generate JWT Access Token (15 min)
    │       │     ├─► Generate Refresh Token (7 days)
    │       │     ├─► Store session in DB
    │       │     └─► Return tokens to client
    │       │
    │       └─► Failure
    │             └─► Return 401 Unauthorized
    │
Protected Request
    │
    ├─► Verify JWT Token
    │       │
    │       ├─► Valid
    │       │     ├─► Extract user & school info
    │       │     ├─► Check user status
    │       │     ├─► Verify school access
    │       │     └─► Proceed to route
    │       │
    │       └─► Invalid/Expired
    │             ├─► Try refresh token
    │             │     ├─► Valid → Issue new access token
    │             │     └─► Invalid → Require re-login
    │             └─► Return 401
```

### 2. Security Layers

**Level 1: Network Security**
- HTTPS/TLS 1.3 encryption
- Rate limiting (100 req/min per IP)
- DDoS protection
- Firewall rules

**Level 2: Authentication**
- Bcrypt password hashing (cost factor: 12)
- JWT with RS256 signing
- Session management
- Multi-factor authentication (optional)

**Level 3: Authorization**
- Role-based access control
- Row-level security in database
- Tenant isolation
- Permission checking

**Level 4: Data Security**
- Input validation & sanitization
- SQL injection prevention (parameterized queries)
- XSS protection (Content Security Policy)
- CSRF tokens
- Encrypted sensitive fields

**Level 5: Audit & Monitoring**
- Activity logging
- Failed login attempts tracking
- Suspicious behavior detection
- Regular security audits

### 3. Security Headers

```javascript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
}));
```

---

## 📡 API Architecture

### RESTful API Design

**Base URL:** `https://api.schoolhub.com/v1`

### Endpoint Structure:

```
/api/v1
├── /auth
│   ├── POST   /login
│   ├── POST   /logout
│   ├── POST   /refresh
│   ├── POST   /forgot-password
│   └── POST   /reset-password
├── /schools (Super Admin only)
│   ├── GET    /schools
│   ├── POST   /schools
│   ├── GET    /schools/:id
│   ├── PUT    /schools/:id
│   └── DELETE /schools/:id
├── /users
│   ├── GET    /users
│   ├── POST   /users
│   ├── GET    /users/:id
│   ├── PUT    /users/:id
│   └── DELETE /users/:id
├── /students
│   ├── GET    /students
│   ├── POST   /students
│   ├── GET    /students/:id
│   ├── PUT    /students/:id
│   ├── DELETE /students/:id
│   └── GET    /students/:id/report-card
├── /teachers
│   ├── GET    /teachers
│   ├── POST   /teachers
│   ├── GET    /teachers/:id
│   ├── PUT    /teachers/:id
│   └── DELETE /teachers/:id
├── /classes
├── /subjects
├── /attendance
├── /exams
├── /results
├── /fees
├── /payments
├── /library
├── /transport
├── /notices
├── /messages
└── /dashboard
    ├── GET /dashboard/overview
    ├── GET /dashboard/analytics
    └── GET /dashboard/stats
```

### API Response Format:

```json
{
  "success": true,
  "data": {
    "students": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  },
  "message": "Students retrieved successfully",
  "timestamp": "2025-11-14T10:30:00Z"
}
```

### Error Response Format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      {
        "field": "email",
        "message": "Email is required"
      }
    ]
  },
  "timestamp": "2025-11-14T10:30:00Z"
}
```

---

## 🚀 Scalability Strategy

### Horizontal Scaling
- Stateless API servers
- Load balancing with Nginx/HAProxy
- Database connection pooling
- Redis for session storage

### Caching Strategy
- Redis for API responses
- CDN for static assets
- Database query caching
- Cache invalidation on updates

### Database Optimization
- Proper indexing
- Query optimization
- Connection pooling (min: 10, max: 100)
- Read replicas for reporting

### File Storage
- AWS S3 / Azure Blob Storage
- CDN for file delivery
- Lazy loading for images
- Compression for documents

---

## 📊 Monitoring & Analytics

### Application Monitoring
- Performance metrics (APM)
- Error tracking (Sentry)
- User activity analytics
- Database performance

### Business Analytics
- Student enrollment trends
- Fee collection reports
- Attendance patterns
- Exam performance analysis

### Infrastructure Monitoring
- Server health checks
- Database monitoring
- API response times
- Resource utilization

---

## 🔄 Backup & Disaster Recovery

### Backup Strategy
- **Daily backups:** Full database backup
- **Hourly backups:** Incremental backups
- **Retention:** 30 days
- **Storage:** Encrypted cloud storage

### Disaster Recovery
- **RTO (Recovery Time Objective):** 4 hours
- **RPO (Recovery Point Objective):** 1 hour
- **Failover:** Automated with health checks
- **Testing:** Monthly DR drills

---

## 🌐 Deployment Architecture

### Production Environment

```
┌─────────────────────────────────────────────────────────┐
│                    Cloud Provider                       │
│                   (AWS/Azure/GCP)                       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Region 1   │  │   Region 2   │  │   Region 3   │ │
│  │   (Primary)  │  │  (Failover)  │  │   (Backup)   │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │         Load Balancer / API Gateway             │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐      │
│  │ App 1  │  │ App 2  │  │ App 3  │  │ App 4  │      │
│  │Container│  │Container│  │Container│  │Container│      │
│  └────────┘  └────────┘  └────────┘  └────────┘      │
│                                                         │
│  ┌─────────────────┐         ┌──────────────────┐     │
│  │   PostgreSQL    │         │      Redis       │     │
│  │  (Primary + RR) │         │     (Cache)      │     │
│  └─────────────────┘         └──────────────────┘     │
│                                                         │
│  ┌─────────────────┐         ┌──────────────────┐     │
│  │   File Storage  │         │  Message Queue   │     │
│  │   (S3/Blob)     │         │   (RabbitMQ)     │     │
│  └─────────────────┘         └──────────────────┘     │
└─────────────────────────────────────────────────────────┘
```

---

## 📦 Technology Stack Summary

### Frontend
- **Framework:** React 18+
- **UI Library:** Tailwind CSS 3+
- **State Management:** Context API / Redux
- **HTTP Client:** Axios
- **Charts:** Chart.js / Recharts
- **Icons:** React Icons
- **Forms:** React Hook Form
- **Validation:** Yup

### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Database:** PostgreSQL 14+
- **ORM:** Sequelize / Prisma
- **Authentication:** JWT (jsonwebtoken)
- **Validation:** Joi / Express-validator
- **File Upload:** Multer
- **PDF Generation:** PDFKit / Puppeteer
- **Email:** Nodemailer
- **Cache:** Redis
- **Testing:** Jest + Supertest

### DevOps
- **Containerization:** Docker
- **Orchestration:** Kubernetes / Docker Compose
- **CI/CD:** GitHub Actions / GitLab CI
- **Monitoring:** Prometheus + Grafana
- **Logging:** Winston / ELK Stack
- **Web Server:** Nginx
- **SSL:** Let's Encrypt

---

## 🎯 Performance Targets

- **API Response Time:** < 200ms (95th percentile)
- **Page Load Time:** < 2 seconds
- **Database Query Time:** < 50ms
- **Concurrent Users:** 10,000+
- **Uptime:** 99.9%
- **Backup Time:** < 30 minutes

---

**Architecture Version:** 1.0
**Last Updated:** 2025-11-14

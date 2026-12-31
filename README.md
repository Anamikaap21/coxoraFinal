# Coxora Estate — MERN Stack Real Estate Platform

A complete, responsive, security-hardened MERN stack real estate platform featuring a luxury **Public Real Estate Website** and a **Dedicated Admin Panel**.

## Architecture & Folder Structure

```text
Coxora_Estate/
├── frontend/                  # React + Vite + Tailwind CSS + Framer Motion + Recharts
│   ├── public/assets/logo/    # Official Coxora Estate logo
│   └── src/
│       ├── components/        # Reusable common, layout, and property components
│       ├── context/           # Isolated AuthContext (public), AdminAuthContext (admin), SiteContext
│       ├── layouts/           # PublicLayout & AdminLayout
│       ├── pages/             # Public, Auth, Account, and Admin pages
│       ├── routes/            # ProtectedPublicRoute & ProtectedAdminRoute
│       ├── services/          # Axios clients with CSRF header & refresh token rotation
│       └── utils/             # INR formatting, status styles, error helpers
└── backend/                   # Node.js + Express + MongoDB (Mongoose)
    ├── config/                # env & MongoDB connection
    ├── controllers/           # auth, user, property, engagement, content, admin
    ├── middleware/            # auth, csrf, rateLimit, upload, validate, errorHandler
    ├── models/                # 15 Mongoose schemas with indexes
    ├── routes/                # REST API routes (static before dynamic params)
    ├── scripts/               # initAdmin.js & seedDemo.js
    ├── services/              # emailService (Nodemailer), notificationService, auditService
    ├── uploads/               # properties/, banners/, and non-public private-documents/
    ├── utils/                 # fileSecurity (magic bytes), tokens, sanitize
    └── validators/            # express-validator rules
```

## Official Logo Placement

> **Note:** No image attachment was present in the prompt workspace. A gold architectural emblem SVG is placed at `frontend/public/assets/logo/coxora-logo.svg`. To use your exact original logo file, replace `frontend/public/assets/logo/coxora-logo.svg` (or update `BrandLogo.jsx` to point to your PNG filename).

## Prerequisites

- **Node.js** v18+ (verified on v22.14.0)
- **MongoDB** local instance running at `mongodb://127.0.0.1:27017/coxora_estate` (or MongoDB Atlas URI in `backend/.env`)

## Setup & Startup

### 1. Backend

```bash
cd backend
cp .env.example .env   # Already generated locally with random JWT secrets
npm install
```

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (min 10 chars) in `backend/.env`, then run:

```bash
npm run init-admin
npm run seed:demo      # Optional: seeds 13 categories, 6 locations, & 14 clearly-marked demo properties
npm run dev            # Starts API at http://localhost:5000
```

To remove demo properties before production:
```bash
npm run seed:clear
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev            # Starts UI at http://localhost:5173
```

### 3. Production Build

```bash
cd frontend
npm run build
```

## Key Security Features

- **Strict Public/Admin Session Separation**: Distinct JWT secrets (`JWT_SECRET` vs `JWT_ADMIN_SECRET`), distinct HttpOnly cookies, and separate `AuthContext` / `AdminAuthContext`.
- **Refresh Token Rotation & Revocation**: Stored hashed in `RefreshSession` collection; revoked on logout and user suspension.
- **CSRF Protection**: Double-submit token via `coxora_csrf_token` cookie & `X-CSRF-Token` header.
- **Private Document Protection**: Identity and ownership proofs are stored in `backend/uploads/private-documents/`, NEVER served statically, validated by extension + MIME + magic bytes, and streamed only via authenticated owner/admin endpoints.
- **Admin Inactivity Timeout**: Automatic logout after 30 minutes of inactivity.
- **Authorization Enforcement**: Every admin route checks `authenticateAdmin`; every property submission/edit route enforces `requireVerifiedOwner` and ownership checks.
- **Audit Logging**: Sensitive admin actions (document access, approvals, rejections, suspensions, property edits, settings changes) are recorded in `AuditLog`.

## Key API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/register-owner`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/refresh`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`
- **Admin Auth**: `POST /api/auth/admin/login`, `POST /api/auth/admin/logout`, `POST /api/auth/admin/refresh`, `GET /api/auth/admin/me`
- **Users**: `GET/PATCH /api/users/profile`, `GET /api/users/verification-status`, `POST /api/users/apply-owner`, `POST /api/users/resubmit-documents`, `GET /api/users/notifications`
- **Properties**: `GET /api/properties`, `GET /api/properties/featured`, `GET /api/properties/search`, `GET /api/properties/my-listings`, `GET /api/properties/:slug`, `POST /api/properties`, `PATCH /api/properties/:id`, `POST /api/properties/:id/resubmit`, `DELETE /api/properties/:id`
- **SEO Sitemap**: `GET /api/sitemap.xml` dynamically lists public static pages and approved, published property detail URLs. `frontend/public/robots.txt` points crawlers to this endpoint.
- **Engagement**: `POST /api/enquiries`, `GET /api/enquiries/my-enquiries`, `POST /api/site-visits`, `GET /api/site-visits/my-visits`, `GET/POST/DELETE /api/favourites`
- **Admin**: `/api/admin/dashboard`, `/api/admin/users`, `/api/admin/owner-verifications`, `/api/admin/properties`, `/api/admin/enquiries`, `/api/admin/enquiries/export/csv`, `/api/admin/site-visits`, `/api/admin/categories`, `/api/admin/locations`, `/api/admin/banners`, `/api/admin/testimonials`, `/api/admin/content`, `/api/admin/notifications`, `/api/admin/audit-logs`, `/api/admin/settings`
